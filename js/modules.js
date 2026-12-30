/* modules.js — configuration for every school module: fields, table columns, filters.
   Field: {n:name, l:label, t:type, r:required, o:options} */
window.MODS = {};
function M(key, cfg) { window.MODS[key] = cfg; }

/* People */
M("students", { title: "Students", group: "People",
  fields: [
    { n:"name", l:"Full name", t:"text", r:1 }, { n:"rollNo", l:"Roll number", t:"text", r:1 },
    { n:"classId", l:"Class ID", t:"number", r:1 }, { n:"parentId", l:"Parent ID", t:"number", r:1 },
    { n:"gender", l:"Gender", t:"select", o:["Male","Female","Other"], r:1 },
    { n:"dob", l:"Date of birth", t:"date" },
    { n:"status", l:"Status", t:"select", o:["Active","Left","Graduated"] } ],
  cols: ["name","rollNo","classId","parentId","gender","status"],
  filters: [{ field:"status", label:"Status", options:["Active","Left","Graduated"] }] });

M("parents", { title: "Parents", group: "People",
  fields: [
    { n:"name", l:"Full name", t:"text", r:1 },
    { n:"relation", l:"Relation", t:"select", o:["Father","Mother","Guardian"], r:1 },
    { n:"phone", l:"Phone", t:"tel", r:1 }, { n:"email", l:"Email", t:"email" } ],
  cols: ["name","relation","phone","email","status"] });

M("admissions", { title: "Admissions", group: "People",
  fields: [
    { n:"applicantName", l:"Applicant name", t:"text", r:1 },
    { n:"appliedClassId", l:"Applied class ID", t:"number", r:1 },
    { n:"appliedOn", l:"Applied on", t:"date", r:1 },
    { n:"parentId", l:"Parent ID", t:"number", r:1 },
    { n:"status", l:"Status", t:"select", o:["Pending","Approved","Rejected"] } ],
  cols: ["applicantName","appliedClassId","appliedOn","status"],
  filters: [{ field:"status", label:"Status", options:["Pending","Approved","Rejected"] }] });

M("teachers", { title: "Teachers", group: "People",
  fields: [
    { n:"name", l:"Teacher name", t:"text", r:1 }, { n:"phone", l:"Phone", t:"tel", r:1 },
    { n:"qualification", l:"Qualification", t:"text" },
    { n:"monthlySalary", l:"Monthly salary (PKR)", t:"number" } ],
  cols: ["name","phone","qualification","monthlySalary","status"] });

/* Academics */
M("classes", { title: "Classes and sections", group: "Academics",
  fields: [
    { n:"name", l:"Class name", t:"text", r:1 }, { n:"section", l:"Section", t:"text", r:1 },
    { n:"classTeacherId", l:"Class teacher ID", t:"number" } ],
  cols: ["name","section","classTeacherId","status"] });

M("subjects", { title: "Subjects", group: "Academics",
  fields: [
    { n:"classId", l:"Class ID", t:"number", r:1 }, { n:"name", l:"Subject name", t:"text", r:1 },
    { n:"code", l:"Subject code", t:"text", r:1 } ],
  cols: ["classId","name","code","status"] });

M("timetable", { title: "Timetable", group: "Academics",
  fields: [
    { n:"classId", l:"Class ID", t:"number", r:1 }, { n:"subjectId", l:"Subject ID", t:"number", r:1 },
    { n:"teacherId", l:"Teacher ID", t:"number", r:1 },
    { n:"day", l:"Day", t:"select", o:["Mon","Tue","Wed","Thu","Fri","Sat"], r:1 },
    { n:"startTime", l:"Start time", t:"time", r:1 }, { n:"endTime", l:"End time", t:"time", r:1 } ],
  cols: ["classId","subjectId","teacherId","day","startTime","endTime"],
  filters: [{ field:"day", label:"Day", options:["Mon","Tue","Wed","Thu","Fri","Sat"] }] });

M("attendance", { title: "Student attendance", group: "Academics",
  fields: [
    { n:"studentId", l:"Student ID", t:"number", r:1 }, { n:"date", l:"Date", t:"date", r:1 },
    { n:"status", l:"Status", t:"select", o:["Present","Absent","Late"], r:1 } ],
  cols: ["studentId","date","status"],
  filters: [{ field:"status", label:"Status", options:["Present","Absent","Late"] }] });

M("staffAttendance", { title: "Staff attendance", group: "Academics",
  fields: [
    { n:"teacherId", l:"Teacher ID", t:"number", r:1 }, { n:"date", l:"Date", t:"date", r:1 },
    { n:"status", l:"Status", t:"select", o:["Present","Absent","Leave"], r:1 } ],
  cols: ["teacherId","date","status"],
  filters: [{ field:"status", label:"Status", options:["Present","Absent","Leave"] }] });

M("homework", { title: "Homework", group: "Academics",
  fields: [
    { n:"classId", l:"Class ID", t:"number", r:1 }, { n:"subjectId", l:"Subject ID", t:"number", r:1 },
    { n:"teacherId", l:"Teacher ID", t:"number", r:1 }, { n:"date", l:"Date", t:"date", r:1 },
    { n:"text", l:"Homework", t:"textarea", r:1 } ],
  cols: ["classId","subjectId","date","status"] });

M("exams", { title: "Exams", group: "Academics",
  fields: [
    { n:"name", l:"Exam name", t:"text", r:1 }, { n:"classId", l:"Class ID", t:"number", r:1 },
    { n:"startDate", l:"Start date", t:"date", r:1 }, { n:"endDate", l:"End date", t:"date", r:1 } ],
  cols: ["name","classId","startDate","endDate","status"] });

M("marks", { title: "Marks and result cards", group: "Academics",
  fields: [
    { n:"examId", l:"Exam ID", t:"number", r:1 }, { n:"studentId", l:"Student ID", t:"number", r:1 },
    { n:"subjectId", l:"Subject ID", t:"number", r:1 },
    { n:"obtained", l:"Marks obtained", t:"number", r:1 },
    { n:"total", l:"Total marks", t:"number", r:1 } ],
  cols: ["examId","studentId","subjectId","obtained","total","status"] });

/* Fees */
M("feeStructures", { title: "Fee structures", group: "Fees",
  fields: [
    { n:"classId", l:"Class ID", t:"number", r:1 }, { n:"title", l:"Fee title", t:"text", r:1 },
    { n:"amount", l:"Amount (PKR)", t:"number", r:1 },
    { n:"frequency", l:"Frequency", t:"select", o:["Monthly","One-time"], r:1 } ],
  cols: ["classId","title","amount","frequency","status"] });

M("feeChallans", { title: "Fee challans", group: "Fees", protect: true,
  fields: [
    { n:"studentId", l:"Student ID", t:"number", r:1 }, { n:"month", l:"Month (YYYY-MM)", t:"text", r:1 },
    { n:"amount", l:"Amount (PKR)", t:"number", r:1 }, { n:"dueDate", l:"Due date", t:"date", r:1 },
    { n:"status", l:"Status", t:"select", o:["Unpaid","Paid","Cancelled","Reversed"] } ],
  cols: ["studentId","month","amount","dueDate","status"],
  filters: [{ field:"status", label:"Status", options:["Unpaid","Paid","Cancelled","Reversed"] }] });

M("feePayments", { title: "Fee payments", group: "Fees", protect: true,
  fields: [
    { n:"challanId", l:"Challan ID", t:"number", r:1 }, { n:"amount", l:"Amount (PKR)", t:"number", r:1 },
    { n:"method", l:"Method", t:"select", o:["JazzCash","EasyPaisa","Card","Bank transfer","Cash"], r:1 },
    { n:"payDate", l:"Payment date", t:"date", r:1 }, { n:"reference", l:"Provider reference", t:"text" },
    { n:"status", l:"Status", t:"select", o:["PendingApproval","Approved","Rejected","Cancelled","Reversed"] } ],
  cols: ["challanId","amount","method","payDate","status"],
  filters: [{ field:"status", label:"Status", options:["PendingApproval","Approved","Rejected","Cancelled","Reversed"] }] });

M("scholarships", { title: "Scholarships and discounts", group: "Fees",
  fields: [
    { n:"studentId", l:"Student ID", t:"number", r:1 },
    { n:"discountPercent", l:"Discount %", t:"number", r:1 },
    { n:"reason", l:"Reason", t:"text", r:1 } ],
  cols: ["studentId","discountPercent","reason","status"] });

/* Facilities */
M("library", { title: "Library books", group: "Facilities",
  fields: [
    { n:"title", l:"Book title", t:"text", r:1 }, { n:"author", l:"Author", t:"text", r:1 },
    { n:"copiesTotal", l:"Total copies", t:"number", r:1 },
    { n:"copiesAvailable", l:"Available copies", t:"number", r:1 } ],
  cols: ["title","author","copiesTotal","copiesAvailable","status"] });

M("transport", { title: "Transport routes", group: "Facilities",
  fields: [
    { n:"name", l:"Route name", t:"text", r:1 }, { n:"vehicleNo", l:"Vehicle number", t:"text", r:1 },
    { n:"driver", l:"Driver", t:"text", r:1 }, { n:"driverPhone", l:"Driver phone", t:"tel" },
    { n:"monthlyFee", l:"Monthly fee (PKR)", t:"number" } ],
  cols: ["name","vehicleNo","driver","monthlyFee","status"] });

M("hostel", { title: "Hostel", group: "Facilities",
  fields: [
    { n:"name", l:"Room name", t:"text", r:1 }, { n:"capacity", l:"Capacity", t:"number", r:1 },
    { n:"occupied", l:"Occupied", t:"number", r:1 } ],
  cols: ["name","capacity","occupied","status"] });

M("certificates", { title: "Certificates", group: "Facilities",
  fields: [
    { n:"studentId", l:"Student ID", t:"number", r:1 },
    { n:"certType", l:"Certificate type", t:"select", o:["Character","Leaving","Merit"], r:1 },
    { n:"body", l:"Certificate text", t:"textarea", r:1 }, { n:"issuedOn", l:"Issued on", t:"date", r:1 } ],
  cols: ["studentId","certType","issuedOn","status"] });

/* Office */
M("events", { title: "Events and notices", group: "Office",
  fields: [
    { n:"title", l:"Title", t:"text", r:1 }, { n:"eventDate", l:"Date", t:"date", r:1 },
    { n:"notice", l:"Notice", t:"textarea" },
    { n:"audience", l:"Audience", t:"select", o:["All","Students","Parents","Teachers"], r:1 } ],
  cols: ["title","eventDate","audience","status"],
  filters: [{ field:"audience", label:"Audience", options:["All","Students","Parents","Teachers"] }] });

M("expenses", { title: "Expenses", group: "Office", protect: true,
  fields: [
    { n:"title", l:"Expense title", t:"text", r:1 },
    { n:"category", l:"Category", t:"select", o:["Lab","Library","Transport","Utilities","Other"], r:1 },
    { n:"amount", l:"Amount (PKR)", t:"number", r:1 }, { n:"expenseDate", l:"Date", t:"date", r:1 },
    { n:"status", l:"Status", t:"select", o:["Recorded","Cancelled","Reversed"] } ],
  cols: ["title","category","amount","expenseDate","status"],
  filters: [{ field:"category", label:"Category", options:["Lab","Library","Transport","Utilities","Other"] }] });

M("payroll", { title: "Payroll", group: "Office", protect: true,
  fields: [
    { n:"teacherId", l:"Teacher ID", t:"number", r:1 }, { n:"month", l:"Month (YYYY-MM)", t:"text", r:1 },
    { n:"amount", l:"Amount (PKR)", t:"number", r:1 },
    { n:"status", l:"Status", t:"select", o:["Pending","Paid","Cancelled","Reversed"] } ],
  cols: ["teacherId","month","amount","status"],
  filters: [{ field:"status", label:"Status", options:["Pending","Paid","Cancelled","Reversed"] }] });

/* Admin */
M("users", { title: "Users and roles", group: "Admin",
  fields: [
    { n:"name", l:"Full name", t:"text", r:1 }, { n:"email", l:"Email", t:"email", r:1 },
    { n:"role", l:"Role", t:"select", o:["Admin","Teacher","Student","Parent"], r:1 },
    { n:"phone", l:"Phone", t:"tel" },
    { n:"status", l:"Status", t:"select", o:["Active","Disabled"] } ],
  cols: ["name","email","role","status"],
  filters: [{ field:"role", label:"Role", options:["Admin","Teacher","Student","Parent"] }] });

M("branches", { title: "Branches", group: "Admin",
  fields: [
    { n:"name", l:"Branch name", t:"text", r:1 }, { n:"city", l:"City", t:"text", r:1 },
    { n:"address", l:"Address", t:"text", r:1 }, { n:"phone", l:"Phone", t:"tel" } ],
  cols: ["name","city","phone","status"] });

M("settings", { title: "Settings", group: "Admin",
  fields: [ { n:"key", l:"Setting key", t:"text", r:1 }, { n:"value", l:"Value", t:"text", r:1 } ],
  cols: ["key","value"] });

M("notifications", { title: "Notifications", group: "Admin",
  fields: [
    { n:"title", l:"Title", t:"text", r:1 }, { n:"message", l:"Message", t:"textarea", r:1 },
    { n:"audience", l:"Audience", t:"select", o:["All","Students","Parents","Teachers"], r:1 },
    { n:"date", l:"Date", t:"date", r:1 } ],
  cols: ["title","audience","date","status"],
  filters: [{ field:"audience", label:"Audience", options:["All","Students","Parents","Teachers"] }] });

M("auditLog", { title: "Audit log", group: "Admin", readonly: true,
  fields: [
    { n:"time", l:"Time", t:"text" }, { n:"user", l:"User", t:"text" }, { n:"action", l:"Action", t:"text" },
    { n:"module", l:"Module", t:"text" }, { n:"recordId", l:"Record ID", t:"text" }, { n:"detail", l:"Detail", t:"text" } ],
  cols: ["time","user","action","module","recordId","detail"] });

M("messages", { title: "Contact messages", group: "Admin",
  fields: [
    { n:"name", l:"From name", t:"text", r:1 }, { n:"email", l:"From email", t:"email", r:1 },
    { n:"subject", l:"Subject", t:"text", r:1 }, { n:"message", l:"Message", t:"textarea", r:1 },
    { n:"date", l:"Date", t:"date", r:1 },
    { n:"status", l:"Status", t:"select", o:["New","Replied"] } ],
  cols: ["name","subject","date","status"],
  filters: [{ field:"status", label:"Status", options:["New","Replied"] }] });

/* SaaS */
M("tenants", { title: "Tenants", group: "SaaS",
  fields: [
    { n:"name", l:"School name", t:"text", r:1 }, { n:"subdomain", l:"Subdomain", t:"text", r:1 },
    { n:"planId", l:"Plan ID", t:"number", r:1 }, { n:"ownerEmail", l:"Owner email", t:"email", r:1 },
    { n:"status", l:"Status", t:"select", o:["Active","Suspended"] } ],
  cols: ["name","subdomain","planId","status"],
  filters: [{ field:"status", label:"Status", options:["Active","Suspended"] }] });

M("plans", { title: "Plans", group: "SaaS",
  fields: [
    { n:"name", l:"Plan name", t:"text", r:1 }, { n:"pricePkr", l:"Price (PKR / month)", t:"number", r:1 },
    { n:"features", l:"Features", t:"textarea", r:1 },
    { n:"active", l:"Active?", t:"select", o:["Yes","No"] } ],
  cols: ["name","pricePkr","active"] });

M("subscriptions", { title: "Subscriptions", group: "SaaS", protect: true,
  fields: [
    { n:"tenantId", l:"Tenant ID", t:"number", r:1 }, { n:"planId", l:"Plan ID", t:"number", r:1 },
    { n:"startDate", l:"Start date", t:"date", r:1 }, { n:"endDate", l:"End date", t:"date", r:1 },
    { n:"status", l:"Status", t:"select", o:["Active","Expired","Cancelled","Reversed"] } ],
  cols: ["tenantId","planId","startDate","endDate","status"],
  filters: [{ field:"status", label:"Status", options:["Active","Expired","Cancelled","Reversed"] }] });

M("subPayments", { title: "Subscription payments", group: "SaaS", protect: true,
  fields: [
    { n:"subscriptionId", l:"Subscription ID", t:"number", r:1 }, { n:"amount", l:"Amount (PKR)", t:"number", r:1 },
    { n:"method", l:"Method", t:"select", o:["JazzCash","EasyPaisa","Card","Bank transfer"], r:1 },
    { n:"payDate", l:"Payment date", t:"date", r:1 }, { n:"reference", l:"Provider reference", t:"text" },
    { n:"status", l:"Status", t:"select", o:["PendingApproval","Approved","Rejected","Cancelled","Reversed"] } ],
  cols: ["subscriptionId","amount","method","payDate","status"],
  filters: [{ field:"status", label:"Status", options:["PendingApproval","Approved","Rejected","Cancelled","Reversed"] }] });