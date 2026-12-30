from django.contrib import admin
from . import models as M

for mdl in [M.Tenant, M.Plan, M.Subscription, M.SubscriptionPayment, M.AuditLog, M.Profile,
            M.Branch, M.Setting, M.Parent, M.ClassSection, M.Subject, M.Teacher, M.Student,
            M.Admission, M.Timetable, M.StudentAttendance, M.StaffAttendance, M.Homework,
            M.Exam, M.Mark, M.FeeStructure, M.FeeChallan, M.FeePayment, M.Scholarship,
            M.LibraryBook, M.TransportRoute, M.HostelRoom, M.Certificate, M.Event,
            M.Expense, M.Payroll, M.Notification, M.ContactMessage]:
    admin.site.register(mdl, admin.ModelAdmin)