"""Tests: CRUD, role permissions, tenant isolation, and the money/marks/attendance rules."""
from datetime import date
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.test import TestCase
from . import models as M
from .api import REG


def setup_school(name="Alpha School"):
    plan = M.Plan.objects.create(name="Standard", price_pkr=6000)
    t = M.Tenant.objects.create(name=name, subdomain=name.lower(), plan=plan, owner_email="a@x.pk")
    M.Subscription.objects.create(tenant=t, plan=plan, start_date=date(2025, 1, 1),
                                  end_date=date(2030, 1, 1), status="Active")
    admin = User.objects.create_user(username="admin@" + name.lower(), password="StrongPass123")
    M.Profile.objects.create(user=admin, tenant=t, role="Admin")
    teacher = User.objects.create_user(username="t@" + name.lower(), password="StrongPass123")
    M.Profile.objects.create(user=teacher, tenant=t, role="Teacher")
    return t, admin, teacher


class CrudTests(TestCase):
    def setUp(self):
        self.t, self.admin, self.teacher = setup_school()
        self.client.login(username="admin@alpha school", password="StrongPass123")

    def api(self, method, url, body=None):
        f = getattr(self.client, method)
        r = f("/api/" + url, body, content_type="application/json")
        return r.status_code, (r.json() if r["Content-Type"].__contains__("json") else {})

    def test_student_crud(self):
        par = M.Parent.objects.create(tenant=self.t, name="Abid", relation="Father", phone="0300")
        klass = M.ClassSection.objects.create(tenant=self.t, name="Class 5", section="A")
        s, d = self.api("post", "students/", {"name": "Ali", "roll_no": "5A-01", "klass": klass.id,
                                              "parent": par.id, "gender": "Male"})
        self.assertEqual(s, 201)
        sid = d["data"]["id"]
        s, d = self.api("get", "students/")
        self.assertEqual(d["total"], 1)
        s, d = self.api("put", "students/%d/" % sid, {"name": "Ali Raza"})
        self.assertEqual(d["data"]["name"], "Ali Raza")
        s, _ = self.api("delete", "students/%d/" % sid)
        self.assertEqual(s, 200)

    def test_tenant_isolation(self):
        t2, a2, _ = setup_school("Beta School")
        par2 = M.Parent.objects.create(tenant=t2, name="X", relation="Father", phone="0311")
        k2 = M.ClassSection.objects.create(tenant=t2, name="C", section="A")
        M.Student.objects.create(tenant=t2, name="Secret", roll_no="1", klass=k2, parent=par2, gender="Male")
        s, d = self.api("get", "students/")
        self.assertEqual(d["total"], 0)  # Alpha admin cannot see Beta students
        s, d = self.api("get", "students/1/")
        self.assertEqual(s, 404)         # direct ID access is blocked too

    def test_teacher_cannot_delete_student(self):
        par = M.Parent.objects.create(tenant=self.t, name="Abid", relation="Father", phone="0300")
        k = M.ClassSection.objects.create(tenant=self.t, name="Class 5", section="A")
        st = M.Student.objects.create(tenant=self.t, name="Ali", roll_no="1", klass=k, parent=par, gender="Male")
        self.client.login(username="t@alpha school", password="StrongPass123")
        r = self.client.delete("/api/students/%d/" % st.id)
        self.assertEqual(r.status_code, 403)

    def test_challan_paid_only_on_approved_payment(self):
        par = M.Parent.objects.create(tenant=self.t, name="Abid", relation="Father", phone="0300")
        k = M.ClassSection.objects.create(tenant=self.t, name="Class 5", section="A")
        st = M.Student.objects.create(tenant=self.t, name="Ali", roll_no="1", klass=k, parent=par, gender="Male")
        ch = M.FeeChallan.objects.create(tenant=self.t, student=st, month="2025-04", amount=5000,
                                         due_date=date(2025, 4, 10))
        pay = M.FeePayment.objects.create(tenant=self.t, challan=ch, amount=5000, method="JazzCash",
                                          pay_date=date(2025, 4, 5))
        self.assertEqual(ch.status, "Unpaid")  # pending payment never marks it paid
        pay.status = "Approved"
        pay.approved_by = self.admin
        pay.save()
        from .api import item_action  # approval flow marks challan paid via API action
        self.client.login(username="admin@alpha school", password="StrongPass123")
        r = self.client.post("/api/feePayments/%d/approve/" % pay.id, '{"reason":"verified"}',
                             content_type="application/json")
        ch.refresh_from_db()
        self.assertEqual(r.status_code, 200)
        self.assertEqual(ch.status, "Paid")

    def test_marks_cannot_exceed_total(self):
        m = M.Mark(tenant=self.t, obtained=120, total=100)
        self.assertRaises(ValidationError, m.full_clean)

    def test_protected_module_blocks_delete(self):
        t2 = M.Teacher.objects.create(tenant=self.t, name="Sir Kamran", phone="0300")
        p = M.Payroll.objects.create(tenant=self.t, teacher=t2, month="2025-04", amount=50000)
        r = self.client.delete("/api/payroll/%d/" % p.id)
        self.assertEqual(r.status_code, 405)

    def test_audit_log_written_and_readonly(self):
        self.client.post("/api/branches/", '{"name":"Main","city":"Lahore","address":"x"}',
                         content_type="application/json")
        s, d = self.api("get", "auditLog/")
        self.assertGreaterEqual(d["total"], 1)
        r = self.client.delete("/api/auditLog/1/")
        self.assertEqual(r.status_code, 403)

    def test_every_module_has_config(self):
        for key in REG:
            self.assertIn("m", REG[key]) and self.assertIn("read", REG[key])