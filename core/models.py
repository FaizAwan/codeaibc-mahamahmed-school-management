"""All models. Every table carries tenant_id — data isolation is enforced in the API too."""
from django.conf import settings
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import models


class Tenant(models.Model):
    name = models.CharField(max_length=120)
    subdomain = models.SlugField(unique=True)
    plan = models.ForeignKey("Plan", on_delete=models.PROTECT)
    status = models.CharField(max_length=20, default="Active")  # Active / Suspended
    owner_email = models.EmailField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Plan(models.Model):
    name = models.CharField(max_length=60)
    price_pkr = models.PositiveIntegerField(default=6000)
    features = models.TextField(default="")
    active = models.BooleanField(default=True)


class Subscription(models.Model):
    """Protected: never hard-deleted, only cancelled/reversed."""
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=20, default="Active")  # Active/Expired/Cancelled/Reversed
    reason = models.CharField(max_length=250, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class SubscriptionPayment(models.Model):
    """Never marked paid without super-admin approval (or a verified provider callback)."""
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE)
    amount = models.PositiveIntegerField()
    method = models.CharField(max_length=30)  # JazzCash / EasyPaisa / Card / Bank transfer
    pay_date = models.DateField()
    status = models.CharField(max_length=20, default="PendingApproval")  # PendingApproval/Approved/Rejected/Cancelled/Reversed
    reference = models.CharField(max_length=80, blank=True, default="")
    reason = models.CharField(max_length=250, blank=True, default="")
    approved_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="subpay_approvals")
    created_at = models.DateTimeField(auto_now_add=True)


class AuditLog(models.Model):
    """Written automatically by the API. Read-only: no create/update/delete endpoints."""
    tenant = models.ForeignKey(Tenant, null=True, on_delete=models.SET_NULL)
    user = models.CharField(max_length=120)
    action = models.CharField(max_length=30)
    module = models.CharField(max_length=40)
    record_id = models.CharField(max_length=20)
    detail = models.TextField(blank=True, default="")
    time = models.DateTimeField(auto_now_add=True)


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    tenant = models.ForeignKey(Tenant, null=True, blank=True, on_delete=models.CASCADE)
    role = models.CharField(max_length=20)  # Admin/Teacher/Student/Parent/SuperAdmin
    phone = models.CharField(max_length=30, blank=True, default="")


class Branch(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    city = models.CharField(max_length=80)
    address = models.CharField(max_length=200)
    phone = models.CharField(max_length=30, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class Setting(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    key = models.CharField(max_length=60)
    value = models.CharField(max_length=200)

    class Meta:
        unique_together = ("tenant", "key")


class Parent(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    relation = models.CharField(max_length=20)  # Father/Mother/Guardian
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class ClassSection(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=40)      # e.g. "Class 5"
    section = models.CharField(max_length=5)    # e.g. "A"
    class_teacher = models.ForeignKey("Teacher", null=True, blank=True, on_delete=models.SET_NULL)

    class Meta:
        unique_together = ("tenant", "name", "section")


class Subject(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    klass = models.ForeignKey(ClassSection, on_delete=models.CASCADE)
    name = models.CharField(max_length=60)
    code = models.CharField(max_length=20)


class Teacher(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    qualification = models.CharField(max_length=120, blank=True, default="")
    monthly_salary = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)


class Student(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    roll_no = models.CharField(max_length=20)
    klass = models.ForeignKey(ClassSection, on_delete=models.PROTECT)
    parent = models.ForeignKey(Parent, on_delete=models.PROTECT)
    gender = models.CharField(max_length=10)
    dob = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, default="Active")  # Active/Left/Graduated
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("tenant", "roll_no")
        indexes = [models.Index(fields=["tenant", "klass"])]


class Admission(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    applicant_name = models.CharField(max_length=120)
    applied_class = models.ForeignKey(ClassSection, on_delete=models.PROTECT)
    applied_on = models.DateField()
    parent = models.ForeignKey(Parent, on_delete=models.PROTECT)
    status = models.CharField(max_length=20, default="Pending")  # Pending/Approved/Rejected


class Timetable(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    klass = models.ForeignKey(ClassSection, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.PROTECT)
    day = models.CharField(max_length=10)  # Mon..Sat
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        indexes = [models.Index(fields=["tenant", "klass", "day"])]


class StudentAttendance(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    date = models.DateField()
    status = models.CharField(max_length=10)  # Present/Absent/Late

    class Meta:
        unique_together = ("tenant", "student", "date")

    @property
    def percent_for_student(self):
        rows = StudentAttendance.objects.filter(tenant=self.tenant, student=self.student)
        total = rows.count() or 1
        present = rows.exclude(status="Absent").count()
        return round(present * 100 / total, 1)


class StaffAttendance(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE)
    date = models.DateField()
    status = models.CharField(max_length=10)  # Present/Absent/Leave

    class Meta:
        unique_together = ("tenant", "teacher", "date")


class Homework(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    klass = models.ForeignKey(ClassSection, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE)
    date = models.DateField()
    text = models.TextField()


class Exam(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=80)   # e.g. "Mid Term 2025"
    klass = models.ForeignKey(ClassSection, on_delete=models.CASCADE)
    start_date = models.DateField()
    end_date = models.DateField()


class Mark(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    exam = models.ForeignKey(Exam, on_delete=models.CASCADE)
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    obtained = models.PositiveIntegerField()
    total = models.PositiveIntegerField(default=100)

    class Meta:
        unique_together = ("tenant", "exam", "student", "subject")

    def clean(self):
        if self.obtained > self.total:
            raise ValidationError({"obtained": "Obtained marks cannot exceed total marks."})

    @property
    def percentage(self):
        return round(self.obtained * 100 / self.total, 1) if self.total else 0


class FeeStructure(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    klass = models.ForeignKey(ClassSection, on_delete=models.CASCADE)
    title = models.CharField(max_length=80)   # e.g. "Monthly tuition"
    amount = models.PositiveIntegerField()
    frequency = models.CharField(max_length=20, default="Monthly")  # Monthly/One-time


class FeeChallan(models.Model):
    """Protected: never erased. Cancel/Reverse with reason."""
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    student = models.ForeignKey(Student, on_delete=models.PROTECT)
    month = models.CharField(max_length=7)    # e.g. "2025-04"
    amount = models.PositiveIntegerField()
    due_date = models.DateField()
    status = models.CharField(max_length=20, default="Unpaid")  # Unpaid/Paid/Cancelled/Reversed
    reason = models.CharField(max_length=250, blank=True, default="")
    acted_by = models.CharField(max_length=120, blank=True, default="")
    acted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("tenant", "student", "month")


class FeePayment(models.Model):
    """A challan becomes Paid ONLY when its payment is Approved."""
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    challan = models.ForeignKey(FeeChallan, on_delete=models.PROTECT)
    amount = models.PositiveIntegerField()
    method = models.CharField(max_length=30)  # JazzCash/EasyPaisa/Card/Bank transfer/Cash
    pay_date = models.DateField()
    status = models.CharField(max_length=20, default="PendingApproval")  # PendingApproval/Approved/Rejected/Cancelled/Reversed
    reference = models.CharField(max_length=80, blank=True, default="")
    reason = models.CharField(max_length=250, blank=True, default="")
    approved_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="fee_approvals")
    created_at = models.DateTimeField(auto_now_add=True)


class Scholarship(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    discount_percent = models.PositiveIntegerField()
    reason = models.CharField(max_length=200)

    def clean(self):
        if self.discount_percent > 100:
            raise ValidationError({"discount_percent": "Discount cannot exceed 100%."})


class LibraryBook(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    title = models.CharField(max_length=160)
    author = models.CharField(max_length=120)
    copies_total = models.PositiveIntegerField(default=1)
    copies_available = models.PositiveIntegerField(default=1)

    def clean(self):
        if self.copies_available > self.copies_total:
            raise ValidationError({"copies_available": "Available copies cannot exceed total copies."})


class TransportRoute(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=80)
    vehicle_no = models.CharField(max_length=30)
    driver = models.CharField(max_length=120)
    driver_phone = models.CharField(max_length=30, blank=True, default="")
    monthly_fee = models.PositiveIntegerField(default=0)


class HostelRoom(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=40)
    capacity = models.PositiveIntegerField(default=1)
    occupied = models.PositiveIntegerField(default=0)

    def clean(self):
        if self.occupied > self.capacity:
            raise ValidationError({"occupied": "Occupied cannot exceed capacity."})


class Certificate(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    cert_type = models.CharField(max_length=40)  # Character/Leaving/Merit
    body = models.TextField()
    issued_on = models.DateField()


class Event(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    title = models.CharField(max_length=120)
    event_date = models.DateField()
    notice = models.TextField(blank=True, default="")
    audience = models.CharField(max_length=20, default="All")  # All/Students/Parents/Teachers


class Expense(models.Model):
    """Protected: never erased."""
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    title = models.CharField(max_length=120)
    category = models.CharField(max_length=40)
    amount = models.PositiveIntegerField()
    expense_date = models.DateField()
    status = models.CharField(max_length=20, default="Recorded")  # Recorded/Cancelled/Reversed
    reason = models.CharField(max_length=250, blank=True, default="")
    acted_by = models.CharField(max_length=120, blank=True, default="")
    acted_at = models.DateTimeField(null=True, blank=True)


class Payroll(models.Model):
    """Protected: never erased."""
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.PROTECT)
    month = models.CharField(max_length=7)
    amount = models.PositiveIntegerField()
    status = models.CharField(max_length=20, default="Pending")  # Pending/Paid/Cancelled/Reversed
    reason = models.CharField(max_length=250, blank=True, default="")
    acted_by = models.CharField(max_length=120, blank=True, default="")
    acted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("tenant", "teacher", "month")


class Notification(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    title = models.CharField(max_length=120)
    message = models.TextField()
    audience = models.CharField(max_length=20, default="All")
    date = models.DateField()


class ContactMessage(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    email = models.EmailField()
    subject = models.CharField(max_length=160)
    message = models.TextField()
    status = models.CharField(max_length=20, default="New")  # New/Replied
    created_at = models.DateTimeField(auto_now_add=True)