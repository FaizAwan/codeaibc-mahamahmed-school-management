/* app.js — screens: dashboard, generic CRUD list/detail/form, toasts, confirm modal.
   Same interface as before; Store now talks to the Django API (see js/data.js). */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const view = $("#view");
  let st = { mod: null, mode: "list", id: null, q: "", filters: {}, sort: null, dir: "asc", page: 1 };

  function toast(msg, isErr) {
    const t = document.createElement("div");
    t.className = "toast" + (isErr ? " err" : ""); t.textContent = msg;
    $("#toast").appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }
  function confirmBox(title, text, onYes) {
    const scrim = document.createElement("div");
    scrim.className = "modal-scrim";
    scrim.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      "<h2>" + esc(title) + "</h2><p>" + esc(text) + "</p>" +
      '<div class="row"><button class="btn" data-no>Keep it</button><button class="btn btn-danger" data-yes>Yes, continue</button></div></div>';
    document.body.appendChild(scrim);
    scrim.querySelector("[data-no]").onclick = () => scrim.remove();
    scrim.querySelector("[data-yes]").onclick = () => { scrim.remove(); onYes(); };
    scrim.addEventListener("click", e => { if (e.target === scrim) scrim.remove(); });
    scrim.querySelector("[data-no]").focus();
  }
  function askReason(title, onOk) {
    const scrim = document.createElement("div");
    scrim.className = "modal-scrim";
    scrim.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + esc(title) + "</h2>" +
      '<div class="field"><label for="reasonIn">Reason (required)</label><input id="reasonIn" type="text"></div>' +
      '<div class="row"><button class="btn" data-no>Cancel</button><button class="btn btn-primary" data-yes>Save</button></div></div>';
    document.body.appendChild(scrim);
    scrim.querySelector("[data-no]").onclick = () => scrim.remove();
    scrim.querySelector("[data-yes]").onclick = () => {
      const r = $("#reasonIn", scrim).value.trim();
      if (!r) { toast("Please write a reason.", true); return; }
      scrim.remove(); onOk(r);
    };
    $("#reasonIn", scrim).focus();
  }

  function parseHash() {
    const h = location.hash.replace(/^#\/?/, "") || "dashboard";
    const p = h.split("/");
    if (p[0] === "dashboard") return { mode: "dashboard" };
    if (window.MODS[p[0]]) {
      st.mod = p[0];
      if (p[1] === "new") return { mode: "form", id: null };
      if (p[1] === "edit") return { mode: "form", id: Number(p[2]) };
      if (p[1] === "view") return { mode: "detail", id: Number(p[2]) };
      return { mode: "list" };
    }
    return { mode: "dashboard" };
  }
  function go(hash) { location.hash = hash; }

  function buildSidebar() {
    const groups = {};
    Object.keys(window.MODS).forEach(k => {
      const g = window.MODS[k].group || "Other";
      (groups[g] = groups[g] || []).push([k, window.MODS[k].title]);
    });
    let html = '<a class="brand" href="#/dashboard">Al-Shifa SMS</a>';
    html += '<div class="nav-group"><h3>Overview</h3><a href="#/dashboard" data-nav="dashboard">Dashboard</a></div>';
    Object.keys(groups).forEach(g => {
      html += '<div class="nav-group"><h3>' + esc(g) + "</h3>" +
        groups[g].map(([k, t]) => '<a href="#/' + k + '" data-nav="' + k + '">' + esc(t) + "</a>").join("") + "</div>";
    });
    $("#sidebarNav").innerHTML = html;
  }

  function setActive(key) {
    document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("active", a.dataset.nav === key));
  }
  function kpi(v, l) { return '<div class="kpi"><b>' + esc(v) + "</b><span>" + esc(l) + "</span></div>"; }
  function emptyState(t, s) { return '<div class="empty"><b>' + esc(t) + "</b>" + esc(s) + "</div>"; }
  function tagFor(v) {
    const s = String(v).toLowerCase();
    if (["cancelled", "reversed", "rejected", "left", "disabled"].includes(s)) return '<span class="tag err">' + esc(v) + "</span>";
    if (["pending", "pendingapproval", "unpaid", "absent", "leave", "suspended", "new", "graduated"].includes(s)) return '<span class="tag warn">' + esc(v) + "</span>";
    if (["active", "approved", "paid", "present", "recorded", "yes", "replied"].includes(s)) return '<span class="tag ok">' + esc(v) + "</span>";
    return '<span class="tag">' + esc(v) + "</span>";
  }

  function renderDashboard() {
    setActive("dashboard");
    const c = m => Store.count(m);
    const challans = Store.list("feeChallans", { perPage: 9999 }).rows;
    const unpaid = challans.filter(r => r.status === "Unpaid");
    const unpaidTotal = unpaid.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const today = new Date().toISOString().slice(0, 10);
    const att = Store.list("attendance", { perPage: 9999 }).rows.filter(r => r.date === today);
    const pct = att.length ? Math.round(att.filter(r => r.status !== "Absent").length * 100 / att.length) : 0;
    const audit = Store.list("auditLog", { perPage: 6 }).rows;
    view.innerHTML =
      '<div class="banner no-print"><p><strong>Do you want to make this DYNAMIC?</strong> This demo stores data only in this browser until the Django server is running.</p>' +
      '<a class="btn btn-sm" href="dynamic.html">See how to upgrade</a></div>' +
      "<h1>Dashboard</h1><p class='lede'>All numbers below are calculated live from the school data.</p>" +
      '<div class="kpis">' +
      kpi(c("students"), "Students") + kpi(c("teachers"), "Teachers") + kpi(c("classes"), "Classes") +
      kpi(pct + "%", "Attendance today") + kpi(unpaid.length, "Unpaid challans") +
      kpi("PKR " + unpaidTotal.toLocaleString(), "Unpaid fee total") +
      "</div>" +
      '<div class="card"><h2>Recent activity (audit log)</h2>' +
      (audit.length ? "<div class='tablewrap'><table><thead><tr><th>Time</th><th>User</th><th>Action</th><th>Module</th><th>Record</th></tr></thead><tbody>" +
        audit.map(r => "<tr><td>" + esc((r.time || "").replace("T", " ").slice(0, 16)) + "</td><td>" + esc(r.user) + "</td><td>" + esc(r.action) +
          "</td><td>" + esc(r.module) + "</td><td>" + esc(r.recordId) + "</td></tr>").join("") + "</tbody></table></div>"
        : emptyState("No activity yet", "Actions you take will appear here.")) +
      '<p class="no-print" style="margin-top:16px"><button class="btn" onclick="window.print()">Print this report</button></p></div>';
  }

  function renderList() {
    const cfg = window.MODS[st.mod]; setActive(st.mod);
    const res = Store.list(st.mod, { q: st.q, filters: st.filters, sortBy: st.sort, sortDir: st.dir, page: st.page, perPage: 8 });
    const filterHtml = (cfg.filters || []).map(f =>
      '<div><label for="flt-' + f.field + '">' + esc(f.label) + "</label><select id='flt-" + f.field + "' data-filter='" + f.field + "'>" +
      '<option value="">All</option>' + f.options.map(o => '<option' + (st.filters[f.field] === o ? " selected" : "") + ">" + esc(o) + "</option>").join("") + "</select></div>").join("");
    const sortOpts = cfg.cols.map(c => '<option value="' + esc(c) + '"' + (st.sort === c ? " selected" : "") + ">Sort: " + esc(c) + "</option>").join("");
    view.innerHTML =
      "<h1>" + esc(cfg.title) + "</h1>" +
      (cfg.readonly ? '<p class="lede">Read-only register. Entries are written automatically by the system and can never be edited or deleted.</p>' :
        cfg.protect ? '<p class="lede">Protected register. Records are never erased — use Cancel or Reverse with a reason instead.</p>' : "") +
      '<div class="toolbar no-print">' +
      '<div class="grow"><label for="q">Search</label><input id="q" type="search" value="' + esc(st.q) + '" placeholder="Search ' + esc(cfg.title) + '..."></div>' +
      filterHtml + '<div><label for="sortSel">Sort</label><select id="sortSel"><option value="">Newest first</option>' + sortOpts + "</select></div>" +
      (cfg.readonly ? "" : '<button class="btn btn-primary" id="addBtn">+ Add new</button>') +
      '<button class="btn" id="printBtn">Print</button></div>' +
      '<div class="card"><div class="tablewrap">' +
      (res.total === 0 ? emptyState("Nothing here yet", cfg.readonly ? "Activity will appear as you use the system." : "Add your first record or change the search.") :
        "<table><thead><tr>" + cfg.cols.map(c => "<th>" + esc(c) + "</th>").join("") + "<th>Actions</th></tr></thead><tbody>" +
        res.rows.map(r => "<tr>" + cfg.cols.map(c => "<td>" + (["status", "active", "audience", "day", "certType", "role", "gender", "frequency", "relation"].includes(c) ? tagFor(r[c]) : esc(r[c])) + "</td>").join("") +
        '<td><div class="acts">' +
        '<a class="btn btn-sm" href="#/' + st.mod + "/view/" + r.id + '">View</a>' +
        (cfg.readonly ? "" : '<a class="btn btn-sm" href="#/' + st.mod + "/edit/" + r.id + '">Edit</a>') +
        (cfg.readonly ? "" : cfg.protect
          ? '<button class="btn btn-sm" data-cancel="' + r.id + '">Cancel</button><button class="btn btn-sm" data-reverse="' + r.id + '">Reverse</button>'
          : '<button class="btn btn-sm btn-danger" data-del="' + r.id + '">Delete</button>') +
        "</div></td></tr>").join("") + "</tbody></table>") +
      "</div>" +
      (res.pages > 1 ? '<div class="pager no-print">' +
        '<button class="btn btn-sm" ' + (res.page <= 1 ? "disabled" : "") + ' data-page="' + (res.page - 1) + '">Prev</button>' +
        Array.from({ length: res.pages }, (_, i) => '<button class="btn btn-sm" data-page="' + (i + 1) + '"' + (res.page === i + 1 ? " aria-current='page'" : "") + ">" + (i + 1) + "</button>").join("") +
        '<button class="btn btn-sm" ' + (res.page >= res.pages ? "disabled" : "") + ' data-page="' + (res.page + 1) + '">Next</button></div>' : "") +
      '<p class="no-print" style="color:var(--muted);font-size:.9rem">' + res.total + " record(s), page " + res.page + " of " + res.pages + "</p></div>";

    $("#q").addEventListener("input", e => { st.q = e.target.value; st.page = 1; renderList(); const q = $("#q"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); });
    document.querySelectorAll("[data-filter]").forEach(s => s.addEventListener("change", e => { st.filters[e.target.dataset.filter] = e.target.value; st.page = 1; renderList(); }));
    $("#sortSel").addEventListener("change", e => { st.sort = e.target.value || null; renderList(); });
    const add = $("#addBtn"); if (add) add.onclick = () => go("#/" + st.mod + "/new");
    $("#printBtn").onclick = () => window.print();
    view.querySelectorAll("[data-page]").forEach(b => b.onclick = () => { st.page = Number(b.dataset.page); renderList(); });
    view.querySelectorAll("[data-del]").forEach(b => b.onclick = () =>
      confirmBox("Delete this record?", "This will permanently remove record #" + b.dataset.del + " from " + cfg.title + ".", () => {
        Store.remove(st.mod, Number(b.dataset.del)); toast("Record deleted."); renderList();
      }));
    view.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () =>
      askReason("Cancel record #" + b.dataset.cancel + "?", reason => {
        Store.cancel(st.mod, Number(b.dataset.cancel), reason); toast("Record cancelled (kept in the register)."); renderList();
      }));
    view.querySelectorAll("[data-reverse]").forEach(b => b.onclick = () =>
      askReason("Reverse record #" + b.dataset.reverse + "?", reason => {
        Store.reverse(st.mod, Number(b.dataset.reverse), reason); toast("Record reversed (kept in the register)."); renderList();
      }));
  }

  function renderDetail() {
    const cfg = window.MODS[st.mod]; setActive(st.mod);
    const r = Store.get(st.mod, st.id);
    if (!r) { view.innerHTML = emptyState("Not found", "This record does not exist."); return; }
    view.innerHTML = "<h1>" + esc(cfg.title) + " #" + r.id + "</h1>" +
      '<div class="card"><dl class="detail">' +
      cfg.fields.map(f => "<dt>" + esc(f.l) + "</dt><dd>" +
        (f.n === "status" ? tagFor(r.status) : esc(r[f.n] ?? "—")) + "</dd>").join("") +
      "<dt>Created</dt><dd>" + esc((r.createdAt || "").replace("T", " ").slice(0, 16)) + "</dd>" +
      (r.reason ? "<dt>Reason</dt><dd>" + esc(r.reason) + "</dd>" : "") + "</dl>" +
      '<p class="no-print" style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<a class="btn" href="#/' + st.mod + '">Back to list</a>' +
      '<button class="btn" onclick="window.print()">Print</button>' +
      (cfg.readonly ? "" : '<a class="btn" href="#/' + st.mod + "/edit/" + r.id + '">Edit</a>') + "</p></div>";
  }

  function renderForm() {
    const cfg = window.MODS[st.mod]; setActive(st.mod);
    const rec = st.id ? Store.get(st.mod, st.id) : {};
    if (st.id && !rec) { view.innerHTML = emptyState("Not found", "This record does not exist."); return; }
    view.innerHTML = "<h1>" + (st.id ? "Edit " : "New ") + esc(cfg.title.replace(/s$/, "")) + "</h1>" +
      '<form class="card" id="f" novalidate>' +
      cfg.fields.map(f => {
        const v = rec[f.n] ?? "";
        const id = "fld-" + f.n;
        let input;
        if (f.t === "select") input = "<select id='" + id + "'>" + f.o.map(o => "<option" + (String(v) === o ? " selected" : "") + ">" + esc(o) + "</option>").join("") + "</select>";
        else if (f.t === "textarea") input = "<textarea id='" + id + "'>" + esc(v) + "</textarea>";
        else input = "<input id='" + id + "' type='" + f.t + "' value='" + esc(v) + "'" + (f.t === "number" ? " min='0' step='any'" : "") + ">";
        return '<div class="field"><label for="' + id + '">' + esc(f.l) + (f.r ? " *" : "") + "</label>" + input + '<p class="err" id="' + id + '-err" hidden></p></div>';
      }).join("") +
      '<div class="row" style="display:flex;gap:12px;justify-content:flex-end">' +
      '<a class="btn" href="#/' + st.mod + '">Cancel</a>' +
      '<button class="btn btn-primary" type="submit">' + (st.id ? "Save changes" : "Create record") + "</button></div></form>";

    $("#f").addEventListener("submit", e => {
      e.preventDefault();
      const obj = {}; let ok = true;
      cfg.fields.forEach(f => {
        const el = $("#fld-" + f.n), err = $("#fld-" + f.n + "-err");
        let v = el.value.trim();
        let msg = "";
        if (f.r && v === "") msg = "This field is required.";
        else if (f.t === "number" && v !== "" && (isNaN(Number(v)) || Number(v) < 0)) msg = "Enter a valid non-negative number.";
        else if (f.t === "email" && v !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = "Enter a valid email address.";
        err.textContent = msg; err.hidden = !msg; el.style.borderColor = msg ? "var(--err)" : "";
        if (msg) ok = false;
        obj[f.n] = f.t === "number" ? (v === "" ? 0 : Number(v)) : v;
      });
      if (!ok) { toast("Please fix the errors in the form.", true); return; }
      try {
        if (st.id) { Store.update(st.mod, st.id, obj); toast("Record updated."); }
        else { const rec2 = Store.create(st.mod, obj); toast("Record created with ID " + rec2.id + "."); }
        go("#/" + st.mod);
      } catch (ex) { toast(ex.message, true); }
    });
  }

  $("#exportBtn").onclick = () => {
    const blob = new Blob([Store.exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "sms-data.json"; a.click();
    toast("Data exported as JSON.");
  };
  $("#importBtn").onclick = () => $("#importFile").click();
  $("#importFile").addEventListener("change", e => {
    const file = e.target.files[0]; if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      try { const n = Store.importJSON(fr.result); toast("Imported " + n + " modules from JSON."); render(); }
      catch (ex) { toast("Import failed: " + ex.message, true); }
    };
    fr.readAsText(file); e.target.value = "";
  });
  $("#resetBtn").onclick = () => confirmBox("Reset demo data?", "All records in this browser will be replaced with the original demo data.", () => {
    Store.reset(); toast("Demo data restored."); render();
  });
  $("#logoutBtn").onclick = () => { localStorage.removeItem("sms.user"); location.href = "login.html"; };

  function render() {
    const r = parseHash();
    st.mode = r.mode; if (r.id !== undefined) st.id = r.id;
    if (st.mode === "dashboard") renderDashboard();
    else if (st.mode === "list") renderList();
    else if (st.mode === "detail") renderDetail();
    else if (st.mode === "form") renderForm();
  }
  window.addEventListener("hashchange", () => { st.q = ""; st.filters = {}; st.page = 1; render(); });
  buildSidebar();
  const u = JSON.parse(localStorage.getItem("sms.user") || "null");
  $("#who").textContent = u ? "Signed in as " + u.name + " (" + u.role + ")" : "Demo mode — no sign-in required";
  render();
})();