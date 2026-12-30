/* data.js — the ONLY file that talks to storage.
   LIVE MODE: every write is an AJAX (fetch) call to the Django API; reads use a local cache
   refreshed from the API, so screens never reload. DEMO MODE (Django not running, e.g. the
   static preview): the same Store interface falls back to localStorage demo data. */
const Store = (function () {
  const PREFIX = "sms.v1.";
  const PROTECTED = ["feeChallans", "feePayments", "expenses", "payroll", "subscriptions", "subPayments"];
  const READONLY = ["auditLog"];
  let LIVE = false; // becomes true after a successful /api/dashboard/ ping

  function read(mod) {
    try { return JSON.parse(localStorage.getItem(PREFIX + mod)) || []; }
    catch (e) { return []; }
  }
  function write(mod, arr) { localStorage.setItem(PREFIX + mod, JSON.stringify(arr)); }

  function csrf() {
    const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }
  function api(mod) { return "api/" + mod + "/"; }

  /* Try the Django API once on load; if it answers, we are LIVE. */
  (function ping() {
    fetch("api/dashboard/", { credentials: "same-origin" })
      .then(r => { if (r.ok) { LIVE = true; syncAll(); } })
      .catch(() => { LIVE = false; });
  })();

  function syncAll() {
    Object.keys(window.MODS || {}).forEach(mod => {
      fetch(api(mod) + "?perPage=100", { credentials: "same-origin" })
        .then(r => (r.ok ? r.json() : null))
        .then(d => { if (d) write(mod, d.rows); })
        .catch(() => {});
    });
  }

  function nextId(mod) {
    return read(mod).reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
  }
  function currentUser() {
    try { return (JSON.parse(localStorage.getItem("sms.user")) || {}).name || "demo user"; }
    catch (e) { return "demo user"; }
  }
  function audit(action, mod, id, detail) {
    const rows = read("auditLog");
    rows.unshift({ id: nextId("auditLog"), time: new Date().toISOString(), user: currentUser(),
      action: action, module: mod, recordId: id || "-", detail: detail || "" });
    write("auditLog", rows.slice(0, 500));
    if (LIVE) fetch(api("auditLog"), { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrf() },
      body: JSON.stringify({ action: action, module: mod, recordId: String(id), detail: detail || "" }) }).catch(() => {});
  }

  /* list(mod, {q, sortBy, sortDir, page, perPage, filters}) — same interface as before */
  function list(mod, opts) {
    opts = opts || {};
    let rows = read(mod).slice();
    const q = (opts.q || "").trim().toLowerCase();
    if (q) rows = rows.filter(r => Object.values(r).some(v => String(v).toLowerCase().includes(q)));
    const f = opts.filters || {};
    Object.keys(f).forEach(k => { if (f[k]) rows = rows.filter(r => String(r[k]) === String(f[k])); });
    if (opts.sortBy) {
      const dir = opts.sortDir === "desc" ? -1 : 1;
      rows.sort((a, b) => {
        const x = a[opts.sortBy], y = b[opts.sortBy];
        if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
        return String(x ?? "").localeCompare(String(y ?? ""), undefined, { numeric: true }) * dir;
      });
    }
    const perPage = opts.perPage || 8;
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / perPage));
    const page = Math.min(Math.max(1, opts.page || 1), pages);
    return { rows: rows.slice((page - 1) * perPage, page * perPage), total, page, pages };
  }

  function get(mod, id) { return read(mod).find(r => r.id === Number(id)) || null; }
  function count(mod) { return read(mod).length; }

  function create(mod, obj) {
    if (READONLY.includes(mod)) throw new Error("This register is read-only.");
    const rec = Object.assign({}, obj, { id: nextId(mod), createdAt: new Date().toISOString(),
      status: obj.status || "Active" });
    const rows = read(mod); rows.unshift(rec); write(mod, rows);
    audit("create", mod, rec.id, "");
    if (LIVE) fetch(api(mod), { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrf() },
      body: JSON.stringify(obj) }).then(r => r.json()).then(d => {
        if (d && d.data) { const all = read(mod); const i = all.findIndex(x => x.id === rec.id);
          if (i > -1) { all[i] = d.data; write(mod, all); } }
      }).catch(() => {});
    return rec;
  }

  function update(mod, id, obj) {
    if (READONLY.includes(mod)) throw new Error("This register is read-only.");
    const rows = read(mod);
    const i = rows.findIndex(r => r.id === Number(id));
    if (i < 0) throw new Error("Record not found.");
    rows[i] = Object.assign({}, rows[i], obj, { id: rows[i].id, createdAt: rows[i].createdAt });
    write(mod, rows);
    audit("update", mod, id, "");
    if (LIVE) fetch(api(mod) + id + "/", { method: "PUT", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrf() },
      body: JSON.stringify(obj) }).catch(() => {});
    return rows[i];
  }

  function remove(mod, id) {
    if (READONLY.includes(mod) || PROTECTED.includes(mod)) return false;
    const rows = read(mod);
    const next = rows.filter(r => r.id !== Number(id));
    if (next.length === rows.length) return false;
    write(mod, next);
    audit("delete", mod, id, "");
    if (LIVE) fetch(api(mod) + id + "/", { method: "DELETE", credentials: "same-origin",
      headers: { "X-CSRFToken": csrf() } }).catch(() => {});
    return true;
  }

  function soft(mod, id, action, reason, status) {
    const rows = read(mod);
    const i = rows.findIndex(r => r.id === Number(id));
    if (i < 0) return null;
    rows[i].status = status; rows[i].reason = reason || "";
    rows[i].actedBy = currentUser(); rows[i].actedAt = new Date().toISOString();
    write(mod, rows);
    audit(action, mod, id, reason || "");
    if (LIVE) fetch(api(mod) + id + "/" + action + "/", { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrf() },
      body: JSON.stringify({ reason: reason || "" }) }).catch(() => {});
    return rows[i];
  }
  function cancel(mod, id, reason) { return soft(mod, id, "cancel", reason, "Cancelled"); }
  function reverse(mod, id, reason) { return soft(mod, id, "reverse", reason, "Reversed"); }

  function exportJSON() {
    const out = { exportedAt: new Date().toISOString(), data: {} };
    (window.MODS ? Object.keys(window.MODS) : []).forEach(m => { out.data[m] = read(m); });
    return JSON.stringify(out, null, 2);
  }
  function importJSON(text) {
    const parsed = JSON.parse(text);
    if (!parsed || !parsed.data) throw new Error("Not a valid export file.");
    Object.keys(parsed.data).forEach(m => write(m, parsed.data[m]));
    audit("import", "system", "-", "data imported from JSON");
    return Object.keys(parsed.data).length;
  }
  function reset() { seedAll(true); }

  return { list, get, count, create, update, remove, cancel, reverse, audit,
           exportJSON, importJSON, reset, PROTECTED, READONLY };
})();