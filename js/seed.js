/* seed.js — school demo data used when the Django API is not running (static preview). */
function seedAll(force) {
  if (!force && localStorage.getItem("sms.seeded.v1")) return;
  var S = function (mod, rows) { localStorage.setItem("sms.v1." + mod, JSON.stringify(rows)); };
  var t = "2025-04-01T09:00:00Z";
  S("students", [
    { id: 1, createdAt: t, name: "Hassan Abid", rollNo: "5A-01", classId: 1, parentId: 1, gender: "Male", dob: "2014-03-12", status: "Active" },
    { id: 2, createdAt: t, name: "Fatima Noor", rollNo: "5A-02", classId: 1, parentId: 2, gender: "Female", dob: "2014-07-02", status: "Active" },
    { id: 3, createdAt: t, name: "Zain Kareem", rollNo: "6A-01", classId: 2, parentId: 3, gender: "Male", dob: "2013-01-25", status: "Active" }
  ]);
  S("parents", [
    { id: 1, createdAt: t, name: "Mr. Abid Hussain", relation: "Father", phone: "0321-9998877", email: "abid@example.com", status: "Active" },
    { id: 2, createdAt: t, name: "Mrs. Saima Noor", relation: "Mother", phone: "0333-1122334", email: "saima@example.com", status: "Active" },
    { id: 3, createdAt: t, name: "Mr. Kareem Bux", relation: "Father", phone: "0300-5566778", email: "kareem@example.com", status: "Active" }
  ]);
  S("admissions", [
    { id: 1, createdAt: t, applicantName: "Maryam Aslam", appliedClassId: 1, appliedOn: "2025-04-02", parentId: 2, status: "Pending" }
  ]);
  S("teachers", [
    { id: 1, createdAt: t, name: "Sir Kamran Ali", phone: "0300-1112223", qualification: "MSc Mathematics", monthlySalary: 60000, status: "Active" },
    { id: 2, createdAt: t, name: "Miss Hina Shah", phone: "0301-2223334", qualification: "MA English", monthlySalary: 55000, status: "Active" }
  ]);
  S("classes", [
    { id: 1, createdAt: t, name: "Class 5", section: "A", classTeacherId: 1, status: "Active" },
    { id: 2, createdAt: t, name: "Class 6", section: "A", classTeacherId: 2, status: "Active" }
  ]);
  S("subjects", [
    { id: 1, createdAt: t, classId: 1, name: "Mathematics", code: "MATH5", status: "Active" },
    { id: 2, createdAt: t, classId: 1, name: "English", code: "ENG5", status: "Active" }
  ]);
  S("timetable", [
    { id: 1, createdAt: t, classId: 1, subjectId: 1, teacherId: 1, day: "Mon", startTime: "08:00", endTime: "08:45", status: "Active" },
    { id: 2, createdAt: t, classId: 1, subjectId: 2, teacherId: 2, day: "Mon", startTime: "08:45", endTime: "09:30", status: "Active" }
  ]);
  S("attendance", [
    { id: 1, createdAt: t, studentId: 1, date: "2025-04-01", status: "Present" },
    { id: 2, createdAt: t, studentId: 2, date: "2025-04-01", status: "Absent" },
    { id: 3, createdAt: t, studentId: 1, date: "2025-04-02", status: "Present" }
  ]);
  S("staffAttendance", [
    { id: 1, createdAt: t, teacherId: 1, date: "2025-04-01", status: "Present" }
  ]);
  S("homework", [
    { id: 1, createdAt: t, classId: 1, subjectId: 1, teacherId: 1, date: "2025-04-01", text: "Exercise 4.2, questions 1 to 5.", status: "Active" }
  ]);
  S("exams", [
    { id: 1, createdAt: t, name: "First Term 2025", classId: 1, startDate: "2025-05-01", endDate: "2025-05-10", status: "Active" }
  ]);
  S("marks", [
    { id: 1, createdAt: t, examId: 1, studentId: 1, subjectId: 1, obtained: 78, total: 100, status: "Active" },
    { id: 2, createdAt: t, examId: 1, studentId: 2, subjectId: 1, obtained: 64, total: 100, status: "Active" }
  ]);
  S("feeStructures", [
    { id: 1, createdAt: t, classId: 1, title: "Monthly tuition", amount: 5000, frequency: "Monthly", status: "Active" }
  ]);
  S("feeChallans", [
    { id: 1, createdAt: t, studentId: 1, month: "2025-04", amount: 5000, dueDate: "2025-04-10", status: "Unpaid" },
    { id: 2, createdAt: t, studentId: 2, month: "2025-04", amount: 5000, dueDate: "2025-04-10", status: "Paid" }
  ]);
  S("feePayments", [
    { id: 1, createdAt: t, challanId: 2, amount: 5000, method: "JazzCash", payDate: "2025-04-03", reference: "JC-10024", status: "Approved" }
  ]);
  S("scholarships", [
    { id: 1, createdAt: t, studentId: 1, discountPercent: 10, reason: "Position holder", status: "Active" }
  ]);
  S("library", [
    { id: 1, createdAt: t, title: "Mathematics for Class 5", author: "PCTB", copiesTotal: 30, copiesAvailable: 28, status: "Active" }
  ]);
  S("transport", [
    { id: 1, createdAt: t, name: "Route 1 — Model Town", vehicleNo: "LEA-1234", driver: "Rashid Mehmood", driverPhone: "0300-7770001", monthlyFee: 2500, status: "Active" }
  ]);
  S("hostel", [
    { id: 1, createdAt: t, name: "Room 101", capacity: 4, occupied: 2, status: "Active" }
  ]);
  S("certificates", [
    { id: 1, createdAt: t, studentId: 1, certType: "Character", body: "Good moral character certificate.", issuedOn: "2025-04-01", status: "Active" }
  ]);
  S("events", [
    { id: 1, createdAt: t, title: "Parent-teacher meeting", eventDate: "2025-04-20", notice: "All parents invited at 10am.", audience: "Parents", status: "Active" }
  ]);
  S("expenses", [
    { id: 1, createdAt: t, title: "Lab chemicals", category: "Lab", amount: 12000, expenseDate: "2025-04-02", status: "Recorded" }
  ]);
  S("payroll", [
    { id: 1, createdAt: t, teacherId: 1, month: "2025-04", amount: 60000, status: "Pending" }
  ]);
  S("users", [
    { id: 1, createdAt: t, name: "School Admin", email: "admin@demoschool.pk", role: "Admin", phone: "", status: "Active" },
    { id: 2, createdAt: t, name: "Sir Kamran Ali", email: "teacher@demoschool.pk", role: "Teacher", phone: "", status: "Active" }
  ]);
  S("branches", [
    { id: 1, createdAt: t, name: "Main Campus", city: "Lahore", address: "12 Main Blvd, Lahore", phone: "042-111222333", status: "Active" }
  ]);
  S("settings", [
    { id: 1, createdAt: t, key: "schoolName", value: "Demo School (sample data)" },
    { id: 2, createdAt: t, key: "currency", value: "PKR" }
  ]);
  S("notifications", [
    { id: 1, createdAt: t, title: "Exams start", message: "First term exams begin on 1 May.", audience: "All", date: "2025-04-05", status: "Active" }
  ]);
  S("auditLog", [
    { id: 1, time: t, user: "system seed", action: "seed", module: "system", recordId: "-", detail: "Demo data loaded" }
  ]);
  S("messages", [
    { id: 1, createdAt: t, name: "Ahmed Nawaz", email: "ahmed@example.com", subject: "Admission enquiry", message: "I want to admit my daughter in Class 5.", date: "2025-04-03", status: "New" }
  ]);
  S("tenants", [
    { id: 1, createdAt: t, name: "Demo School", subdomain: "demo-school", planId: 1, ownerEmail: "admin@demoschool.pk", status: "Active" }
  ]);
  S("plans", [
    { id: 1, createdAt: t, name: "Standard", pricePkr: 6000, features: "All modules, unlimited students", active: "Yes" }
  ]);
  S("subscriptions", [
    { id: 1, createdAt: t, tenantId: 1, planId: 1, startDate: "2025-04-01", endDate: "2025-04-30", status: "Active" }
  ]);
  S("subPayments", [
    { id: 1, createdAt: t, subscriptionId: 1, amount: 6000, method: "Bank transfer", payDate: "2025-04-01", reference: "BT-8891", status: "Approved" }
  ]);
  localStorage.setItem("sms.seeded.v1", "1");
}
seedAll(false);