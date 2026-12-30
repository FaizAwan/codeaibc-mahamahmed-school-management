"""Generic JSON API: list (search/filter/sort/pagination) + detail + create + update +
delete (or cancel/reverse for protected modules), with role checks and tenant isolation."""
import json
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.core.cache import cache
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.db.models import Q
from . import models as M

# ---- module registry: model, searchable fields, allowed roles, protection ----
REG = {
    "students":      dict(m=M.Student, q=["name", "roll_no"], write=["Admin"], read=["Admin", "Teacher", "Student", "Parent"]),
    "parents":       dict(m=M.Parent, q=["name", "phone"], write=["Admin"], read=["Admin", "Teacher"]),
    "admissions":    dict(m=M.Admission, q=["applicant_name"], write=["Admin"], read=["Admin", "Teacher"]),
    "classes":       dict(m=M.ClassSection, q=["name", "section"], write=["Admin"], read=["Admin", "Teacher", "Student", "Parent"]),
    "subjects":      dict(m=M.Subject, q=["name", "code"], write=["Admin"], read=["Admin", "Teacher", "Student"]),
    "teachers":      dict(m=M.Teacher, q=["name"], write=["Admin"], read=["Admin", "Teacher"]),
    "timetable":     dict(m=M.Timetable, q=["day"], write=["Admin"], read=["Admin", "Teacher", "Student", "Parent"]),
    "attendance":    dict(m=M.StudentAttendance, q=["status"], write=["Admin", "Teacher"], read=["Admin", "Teacher", "Parent"]),
    "staffAttendance": dict(m=M.StaffAttendance, q=["status"], write=["Admin"], read=["Admin"]),
    "homework":      dict(m=M.Homework, q=["text"], write=["Admin", "Teacher"], read=["Admin", "Teacher", "Student", "Parent"]),
    "exams":         dict(m=M.Exam, q=["name"], write=["Admin"], read=["Admin", "Teacher", "Student", "Parent"]),
    "marks":         dict(m=M.Mark, q=[], write=["Admin", "Teacher"], read=["Admin", "Teacher", "Student", "Parent"]),
    "feeStructures": dict(m=M.FeeStructure, q=["title"], write=["Admin"], read=["Admin"]),
    "feeChallans":   dict(m=M.FeeChallan, q=["month", "status"], write=["Admin"], read=["Admin", "Parent"], protected=True),
    "feePayments":   dict(m=M.FeePayment, q=["method", "status"], write=["Admin"], read=["Admin", "Parent"], protected=True),
    "scholarships":  dict(m=M.Scholarship, q=["reason"], write=["Admin"], read=["Admin", "Parent"]),
    "library":       dict(m=M.LibraryBook, q=["title", "author"], write=["Admin"], read=["Admin", "Student"]),
    "transport":     dict(m=M.TransportRoute, q=["name", "driver"], write=["Admin"], read=["Admin", "Parent"]),
    "hostel":        dict(m=M.HostelRoom, q=["name"], write=["Admin"], read=["Admin"]),
    "certificates":  dict(m=M.Certificate, q=["cert_type"], write=["Admin"], read=["Admin", "Student"]),
    "events":        dict(m=M.Event, q=["title"], write=["Admin"], read=["Admin", "Teacher", "Student", "Parent"]),
    "expenses":      dict(m=M.Expense, q=["title", "category"], write=["Admin"], read=["Admin"], protected=True),
    "payroll":       dict(m=M.Payroll, q=["month"], write=["Admin"], read=["Admin"], protected=True),
    "users":         dict(m=M.Profile, q=["role"], write=["Admin"], read=["Admin"]),
    "branches":      dict(m=M.Branch, q=["name", "city"], write=["Admin"], read=["Admin"]),
    "settings":      dict(m=M.Setting, q=["key"], write=["Admin"], read=["Admin"]),
    "notifications": dict(m=M.Notification, q=["title"], write=["Admin"], read=["Admin", "Teacher", "Student", "Parent"]),
    "auditLog":      dict(m=M.AuditLog, q=["action", "module"], write=[], read=["Admin"], readonly=True),
    "messages":      dict(m=M.ContactMessage, q=["name", "subject"], write=["Admin"], read=["Admin"]),
    "tenants":       dict(m=M.Tenant, q=["name", "subdomain"], write=["SuperAdmin"], read=["SuperAdmin"], global_scope=True),
    "plans":         dict(m=M.Plan, q=["name"], write=["SuperAdmin"], read=["SuperAdmin", "Admin"], global_scope=True),
    "subscriptions": dict(m=M.Subscription, q=["status"], write=["SuperAdmin"], read=["SuperAdmin", "Admin"], protected=True, global_scope=True),
    "subPayments":   dict(m=M.SubscriptionPayment, q=["method", "status"], write=["SuperAdmin"], read=["SuperAdmin", "Admin"], protected=True, global_scope=True),
}

EDITABLE = {  # whitelist of writable fields per module (security: mass-assignment protection)
    "students": ["name", "roll_no", "klass", "parent", "gender", "dob", "status"],
    "parents": ["name", "relation", "phone", "email"],
    "admissions": ["applicant_name", "applied_class", "applied_on", "parent", "status"],
    "classes": ["name", "section", "class_teacher"],
    "subjects": ["klass", "name", "code"],
    "teachers": ["name", "phone", "qualification", "monthly_salary"],
    "timetable": ["klass", "subject", "teacher", "day", "start_time", "end_time"],
    "attendance": ["student", "date", "status"],
    "staffAttendance": ["teacher", "date", "status"],
    "homework": ["klass", "subject", "teacher", "date", "text"],
    "exams": ["name", "klass", "start_date", "end_date"],
    "marks": ["exam", "student", "subject", "obtained", "total"],
    "feeStructures": ["klass", "title", "amount", "frequency"],
    "feeChallans": ["student", "month", "amount", "due_date"],
    "feePayments": ["challan", "amount", "method", "pay_date", "reference"],
    "scholarships": ["student", "discount_percent", "reason"],
    "library": ["title", "author", "copies_total", "copies_available"],
    "transport": ["name", "vehicle_no", "driver", "driver_phone", "monthly_fee"],
    "hostel": ["name", "capacity", "occupied"],
    "certificates": ["student", "cert_type", "body", "issued_on"],
    "events": ["title", "event_date", "notice", "audience"],
    "expenses": ["title", "category", "amount", "expense_date"],
    "payroll": ["teacher", "month", "amount", "status"],
    "users": ["role", "phone"],
    "branches": ["name", "city", "address", "phone"],
    "settings": ["key", "value"],
    "notifications": ["title", "message", "audience", "date"],
    "messages": ["name", "email", "subject", "message", "status"],
    "tenants": ["name", "subdomain", "plan", "owner_email", "status"],
    "plans": ["name", "price_pkr", "features", "active"],
    "subscriptions": ["tenant", "plan", "start_date", "end_date", "status"],
    "subPayments": ["subscription", "amount", "method", "pay_date", "reference"],
}

FK_FIELDS = {  # incoming ints that are foreign keys (for tenant stamping checks)
    "klass": M.ClassSection, "parent": M.Parent, "class_teacher": M.Teacher, "subject": M.Subject,
    "teacher": M.Teacher, "student": M.Student, "applied_class": M.ClassSection, "exam": M.Exam,
    "challan": M.FeeChallan, "subscription": M.Subscription, "plan": M.Plan,
}


def j(data, status=200):
    return JsonResponse(data, status=status)


def err(msg, status=400):
    return j({"error": {"message": msg}}, status)


def profile_of(user):
    return getattr(user, "profile", None)


def audit(user, tenant, action, module, rid, detail=""):
    M.AuditLog.objects.create(tenant=tenant, user=getattr(user, "username", "anonymous"),
                              action=action, module=module, record_id=str(rid), detail=detail)


def tenant_active(tenant):
    """Block unpaid/expired tenants: they must have an Active subscription."""
    if tenant is None:
        return True
    return M.Subscription.objects.filter(tenant=tenant, status="Active").exists() and tenant.status == "Active"


def get_ctx(request, module):
    cfg = REG.get(module)
    if not cfg:
        return None, err("Unknown module.", 404)
    if not request.user.is_authenticated:
        return None, err("Please log in.", 401)
    prof = profile_of(request.user)
    if prof is None:
        return None, err("No profile for this user.", 403)
    role = "SuperAdmin" if request.user.is_superuser else prof.role
    if role not in cfg["read"]:
        return None, err("Your role (" + role + ") cannot view this module.", 403)
    if not cfg.get("global_scope"):
        if not tenant_active(prof.tenant):
            return None, err("Your school subscription is inactive or expired. Contact the super admin.", 402)
    return (cfg, role, prof), None


def clean_value(v):
    if v in ("", None):
        return None
    return v


def build_instance(module, cfg, data, tenant):
    m = cfg["m"]
    fields = EDITABLE.get(module, [])
    kwargs = {}
    for f in fields:
        if f not in data:
            continue
        v = clean_value(data[f])
        if f in FK_FIELDS and v is not None:
            try:
                v = FK_FIELDS[f].objects.get(pk=v)
            except FK_FIELDS[f].DoesNotExist:
                raise ValueError("Invalid value for " + f + ".")
        kwargs[f] = v
    obj = m(**kwargs)
    if not cfg.get("global_scope"):
        obj.tenant = tenant
    return obj


@ensure_csrf_cookie
def collection(request, module):
    ctx, e = get_ctx(request, module)
    if e:
        return e
    cfg, role, prof = ctx
    m = cfg["m"]
    tenant = None if cfg.get("global_scope") else prof.tenant

    if request.method == "GET":
        qs = m.objects.all()
        if tenant is not None:
            qs = qs.filter(tenant=tenant)
        q = request.GET.get("q", "").strip()
        if q and cfg["q"]:
            cond = Q()
            for f in cfg["q"]:
                cond |= Q(**{f + "__icontains": q})
            qs = qs.filter(cond)
        for key in ("status", "month", "day", "audience", "type", "category", "method", "role"):
            v = request.GET.get(key)
            if v:
                qs = qs.filter(**{key: v})
        sort = request.GET.get("sort", "-id")
        if sort.lstrip("-").replace("_", "") .isalnum():
            qs = qs.order_by(sort)
        total = qs.count()
        try:
            page = max(1, int(request.GET.get("page", 1)))
            per = min(100, max(1, int(request.GET.get("perPage", 8))))
        except ValueError:
            page, per = 1, 8
        pages = max(1, -(-total // per))
        rows = [row_to_dict(r) for r in qs[(page - 1) * per: page * per]]
        return j({"rows": rows, "total": total, "page": page, "pages": pages})

    if request.method == "POST":
        if role not in cfg["write"] or cfg.get("readonly"):
            return err("Your role cannot create records here.", 403)
        try:
            data = json.loads(request.body or "{}")
        except json.JSONDecodeError:
            return err("Invalid JSON body.")
        try:
            with transaction.atomic():
                obj = build_instance(module, cfg, data, tenant)
                obj.full_clean()
                obj.save()
                after_save(module, obj, request.user)
                audit(request.user, tenant, "create", module, obj.id)
        except ValueError as ex:
            return err(str(ex))
        except Exception as ex:
            msg = getattr(ex, "message_dict", None) or str(ex)
            return err("Validation failed: " + str(msg))
        return j({"data": row_to_dict(obj)}, 201)

    return err("Method not allowed.", 405)


def after_save(module, obj, user):
    """Business rules that run after a record is saved."""
    if module == "feePayments" and obj.status == "PendingApproval":
        pass  # challan stays Unpaid until approval below
    if module == "marks":
        obj.full_clean()  # obtained <= total enforced again inside transaction


@ensure_csrf_cookie
def item(request, module, rid):
    ctx, e = get_ctx(request, module)
    if e:
        return e
    cfg, role, prof = ctx
    m = cfg["m"]
    try:
        obj = m.objects.get(pk=rid)
    except m.DoesNotExist:
        return err("Record not found.", 404)
    # tenant isolation: a record from another school is invisible (404, not 403)
    if not cfg.get("global_scope") and obj.tenant_id != prof.tenant_id:
        return err("Record not found.", 404)

    if request.method == "GET":
        return j({"data": row_to_dict(obj)})

    if request.method in ("PUT", "PATCH"):
        if role not in cfg["write"] or cfg.get("readonly"):
            return err("Your role cannot edit records here.", 403)
        try:
            data = json.loads(request.body or "{}")
        except json.JSONDecodeError:
            return err("Invalid JSON body.")
        try:
            with transaction.atomic():
                fresh = build_instance(module, cfg, {**row_to_dict(obj), **data}, prof.tenant) if not cfg.get("global_scope") else None
                if fresh is None:
                    for f in EDITABLE.get(module, []):
                        if f in data:
                            v = clean_value(data[f])
                            if f in FK_FIELDS and v is not None:
                                v = FK_FIELDS[f].objects.get(pk=v)
                            setattr(obj, f, v)
                else:
                    fresh.id = obj.id
                    fresh.tenant = obj.tenant
                    fresh.created_at = obj.created_at
                    obj = fresh
                obj.full_clean()
                obj.save()
                audit(request.user, prof.tenant, "update", module, obj.id)
        except (ValueError, FK_FIELDS["plan"].DoesNotExist) as ex:
            return err(str(ex))
        except Exception as ex:
            return err("Validation failed: " + str(getattr(ex, "message_dict", ex)))
        return j({"data": row_to_dict(obj)})

    if request.method == "DELETE":
        if cfg.get("readonly"):
            return err("The audit log is read-only.", 403)
        if cfg.get("protected"):
            return err("This register is protected. Use Cancel or Reverse with a reason instead of delete.", 405)
        if role not in cfg["write"]:
            return err("Your role cannot delete records here.", 403)
        obj.delete()
        audit(request.user, prof.tenant, "delete", module, rid)
        return j({"data": {"deleted": rid}})

    return err("Method not allowed.", 405)


def item_action(request, module, rid, action):
    """cancel / reverse / approve — protected records are never erased."""
    ctx, e = get_ctx(request, module)
    if e:
        return e
    cfg, role, prof = ctx
    m = cfg["m"]
    try:
        obj = m.objects.get(pk=rid)
    except m.DoesNotExist:
        return err("Record not found.", 404)
    if not cfg.get("global_scope") and obj.tenant_id != prof.tenant_id:
        return err("Record not found.", 404)
    if action not in ("cancel", "reverse", "approve", "reject"):
        return err("Unknown action.", 404)
    if role not in cfg["write"]:
        return err("Your role cannot do this.", 403)

    try:
        body = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return err("Invalid JSON body.")
    reason = str(body.get("reason", "")).strip()
    if action in ("cancel", "reverse") and not reason:
        return err("A reason is required.")

    with transaction.atomic():
        if action == "cancel":
            obj.status = "Cancelled"
        elif action == "reverse":
            obj.status = "Reversed"
        elif action == "approve":
            obj.status = "Approved"
        elif action == "reject":
            obj.status = "Rejected"
        if hasattr(obj, "reason"):
            obj.reason = reason or obj.reason
        if hasattr(obj, "acted_by"):
            obj.acted_by = request.user.username
            obj.acted_at = timezone.now()
        if hasattr(obj, "approved_by"):
            obj.approved_by = request.user
        if module == "feePayments" and action == "approve":
            obj.challan.status = "Paid"   # challan becomes Paid ONLY on verified approval
            obj.challan.save()
        if module == "feePayments" and action == "reject":
            obj.challan.status = "Unpaid"
            obj.challan.save()
        if module == "subPayments" and action == "approve":
            obj.approved_by = request.user
        obj.save()
        audit(request.user, prof.tenant, action, module, rid, reason)
    return j({"data": row_to_dict(obj)})


def row_to_dict(obj):
    out = {}
    for f in obj._meta.fields:
        if f.name in ("tenant",):
            continue
        v = getattr(obj, f.name)
        if hasattr(v, "isoformat"):
            v = v.isoformat()
        elif hasattr(v, "pk"):
            v = v.pk
        out[f.name] = v
    return out


# ---------------- auth ----------------
@csrf_exempt
def login_view(request):
    if request.method != "POST":
        return err("POST required.", 405)
    ip = request.META.get("REMOTE_ADDR", "x")
    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return err("Invalid JSON body.")
    username = str(data.get("username", "")).strip()
    # simple login rate limit: 5 failures per username+ip, locked 5 minutes
    key = "loginfail:" + username + ":" + ip
    if cache.get(key, 0) >= 5:
        return err("Too many failed attempts. Try again in 5 minutes.", 429)
    user = authenticate(request, username=username, password=str(data.get("password", "")))
    if user is None:
        cache.set(key, cache.get(key, 0) + 1, 300)
        return err("Wrong username or password.", 401)
    login(request, user)
    cache.delete(key)
    audit(user, getattr(profile_of(user), "tenant", None), "login", "auth", user.id)
    return j({"data": {"id": user.id, "username": user.username,
                       "role": "SuperAdmin" if user.is_superuser else getattr(profile_of(user), "role", "")}})


def logout_view(request):
    logout(request)
    return j({"data": {"ok": True}})


def me_view(request):
    if not request.user.is_authenticated:
        return err("Not logged in.", 401)
    prof = profile_of(request.user)
    return j({"data": {"username": request.user.username,
                       "role": "SuperAdmin" if request.user.is_superuser else getattr(prof, "role", ""),
                       "tenant": getattr(prof, "tenant_id", None)}})


@csrf_exempt
def signup_view(request):
    """Demo tenant sign-up: creates tenant + admin account, PendingApproval subscription."""
    if request.method != "POST":
        return err("POST required.", 405)
    try:
        d = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return err("Invalid JSON body.")
    school, admin, email, pw = (str(d.get(k, "")).strip() for k in ("school", "admin", "email", "password"))
    if not (school and admin and email and pw):
        return err("school, admin, email and password are required.")
    plan = M.Plan.objects.filter(active=True).first()
    if not plan:
        return err("No plans configured yet.")
    subdomain = "".join(c if c.isalnum() else "-" for c in school.lower()).strip("-")[:40]
    if M.Tenant.objects.filter(subdomain=subdomain).exists():
        return err("A school with a similar name already exists.")
    if User.objects.filter(username=email).exists():
        return err("An account with this email already exists.")
    with transaction.atomic():
        tenant = M.Tenant.objects.create(name=school, subdomain=subdomain, plan=plan, owner_email=email)
        sub = M.Subscription.objects.create(tenant=tenant, plan=plan,
                                            start_date=timezone.localdate(),
                                            end_date=timezone.localdate() + timezone.timedelta(days=30),
                                            status="Active")  # 30-day trial; renewal needs approved payment
        user = User.objects.create_user(username=email, email=email, password=pw, first_name=admin)
        M.Profile.objects.create(user=user, tenant=tenant, role="Admin")
        audit(user, tenant, "signup", "tenants", tenant.id, "trial subscription started")
    return j({"data": {"tenant": tenant.id, "subscription": sub.id}}, 201)


def approve_subpayment(request, pid, decision):
    """Super admin approves or rejects a subscription payment."""
    if not request.user.is_authenticated or not request.user.is_superuser:
        return err("Only the super admin can approve payments.", 403)
    if decision not in ("approve", "reject"):
        return err("Unknown decision.", 404)
    try:
        pay = M.SubscriptionPayment.objects.select_related("subscription").get(pk=pid)
    except M.SubscriptionPayment.DoesNotExist:
        return err("Payment not found.", 404)
    try:
        reason = str(json.loads(request.body or "{}").get("reason", ""))
    except json.JSONDecodeError:
        return err("Invalid JSON body.")
    with transaction.atomic():
        pay.status = "Approved" if decision == "approve" else "Rejected"
        pay.approved_by = request.user
        pay.reason = reason
        pay.save()
        if decision == "approve":
            sub = pay.subscription
            sub.end_date = max(sub.end_date, timezone.localdate()) + timezone.timedelta(days=30)
            sub.status = "Active"
            sub.save()
    audit(request.user, pay.subscription.tenant, decision, "subPayments", pay.id, reason)
    return j({"data": row_to_dict(pay)})


def dashboard(request):
    if not request.user.is_authenticated:
        return err("Please log in.", 401)
    prof = profile_of(request.user)
    t = prof.tenant
    def c(m):
        return m.objects.filter(tenant=t).count() if t else 0
    unpaid = M.FeeChallan.objects.filter(tenant=t, status="Unpaid") if t else M.FeeChallan.objects.none()
    today = timezone.localdate()
    att = M.StudentAttendance.objects.filter(tenant=t, date=today) if t else M.StudentAttendance.objects.none()
    present = att.exclude(status="Absent").count()
    return j({"data": {
        "students": c(M.Student), "teachers": c(M.Teacher), "classes": c(M.ClassSection),
        "unpaidChallans": unpaid.count(),
        "unpaidTotal": sum(x.amount for x in unpaid),
        "attendanceToday": (round(present * 100 / att.count(), 1) if att.count() else 0),
        "pendingExams": c(M.Exam),
    }})