"""python manage.py seed_demo — creates a demo school with realistic data."""
from datetime import date, timedelta
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from core import models as M


class Command(BaseCommand):
    help = "Seed demo school data"

    def handle(self, *args, **opts):
        if M.Tenant.objects.filter(subdomain="demo-school").exists():
            self.stdout.write("Demo data already exists — skipping.")
            return
        plan = M.Plan.objects.create(name="Standard", price_pkr=6000, features="All modules", active=True)
        t = M.Tenant.objects.create(name="Demo School", subdomain="demo-school", plan=plan,
                                    owner_email="admin@demoschool.pk")
        M.Subscription.objects.create(tenant=t, plan=plan, start_date=date.today(),
                                      end_date=date.today() + timedelta(days=30), status="Active")
        admin = User.objects.create_user(username="admin@demoschool.pk", password="Demo12345!",
                                         first_name="School Admin")
        M.Profile.objects.create(user=admin, tenant=t, role="Admin")
        teacher_user = User.objects.create_user(username="teacher@demoschool.pk", password="Demo12345!",
                                                first_name="Sir Kamran")
        k = M.ClassSection.objects.create(tenant=t, name="Class 5", section="A")
        s1 = M.Subject.objects.create(tenant=t, klass=k, name="Mathematics", code="MATH5")
        tch = M.Teacher.objects.create(tenant=t, name="Sir Kamran Ali", phone="0300-1112223",
                                       qualification="MSc Mathematics", monthly_salary=60000)
        M.Profile.objects.filter(user=teacher_user).update(tenant=t, role="Teacher")
        k.class_teacher = tch
        k.save()
        par = M.Parent.objects.create(tenant=t, name="Mr. Abid Hussain", relation="Father", phone="0321-9998877")
        st = M.Student.objects.create(tenant=t, name="Hassan Abid", roll_no="5A-01", klass=k,
                                      parent=par, gender="Male", dob=date(2014, 3, 12))
        M.Timetable.objects.create(tenant=t, klass=k, subject=s1, teacher=tch, day="Mon",
                                   start_time="08:00", end_time="08:45")
        for d in range(1, 6):
            M.StudentAttendance.objects.create(tenant=t, student=st, date=date.today() - timedelta(days=d),
                                               status="Present" if d != 3 else "Absent")
        exam = M.Exam.objects.create(tenant=t, name="First Term", klass=k,
                                     start_date=date.today(), end_date=date.today() + timedelta(days=7))
        M.Mark.objects.create(tenant=t, exam=exam, student=st, subject=s1, obtained=78, total=100)
        M.FeeStructure.objects.create(tenant=t, klass=k, title="Monthly tuition", amount=5000)
        ch = M.FeeChallan.objects.create(tenant=t, student=st, month=date.today().strftime("%Y-%m"),
                                         amount=5000, due_date=date.today() + timedelta(days=10))
        M.FeePayment.objects.create(tenant=t, challan=ch, amount=5000, method="JazzCash",
                                    pay_date=date.today(), reference="JC-DEMO-1")
        M.Scholarship.objects.create(tenant=t, student=st, discount_percent=10, reason="Position holder")
        M.LibraryBook.objects.create(tenant=t, title="Mathematics for Class 5", author="PCTB", copies_total=30, copies_available=28)
        M.TransportRoute.objects.create(tenant=t, name="Route 1 — Model Town", vehicle_no="LEA-1234",
                                        driver="Rashid", monthly_fee=2500)
        M.HostelRoom.objects.create(tenant=t, name="Room 101", capacity=4, occupied=2)
        M.Event.objects.create(tenant=t, title="Parent-teacher meeting", event_date=date.today() + timedelta(days=5),
                               notice="All parents are invited at 10am.")
        M.Expense.objects.create(tenant=t, title="Lab chemicals", category="Lab", amount=12000, expense_date=date.today())
        M.Payroll.objects.create(tenant=t, teacher=tch, month=date.today().strftime("%Y-%m"), amount=60000)
        M.Notification.objects.create(tenant=t, title="Exams start", message="First term exams begin this week.")
        M.Setting.objects.create(tenant=t, key="schoolName", value="Demo School (sample data)")
        M.Branch.objects.create(tenant=t, name="Main Campus", city="Lahore", address="12 Main Blvd")
        M.AuditLog.objects.create(tenant=t, user="seed", action="seed", module="system", record_id="-",
                                  detail="Demo data created")
        self.stdout.write("Demo school created. Logins: admin@demoschool.pk / Demo12345! and teacher@demoschool.pk / Demo12345!")