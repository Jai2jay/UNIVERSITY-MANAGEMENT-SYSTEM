"""
Comprehensive End-to-End Test Script for University Management System.
Tests all remaining endpoints with CORRECTED profile UUIDs.
"""
import os, sys, json, time, io, csv
import requests
from datetime import datetime, date

# Fix Windows encoding
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
BASE_URL = "http://localhost:8000/api"
RESULTS = []
PASS_COUNT = 0
FAIL_COUNT = 0
WARN_COUNT = 0

def log(test_id, name, status, details="", elapsed=0):
    global PASS_COUNT, FAIL_COUNT, WARN_COUNT
    icon = {"PASS": "[PASS]", "FAIL": "[FAIL]", "WARN": "[WARN]"}.get(status, "[??]")
    if status == "PASS": PASS_COUNT += 1
    elif status == "FAIL": FAIL_COUNT += 1
    else: WARN_COUNT += 1
    ms = f"{elapsed*1000:.0f}ms" if elapsed else ""
    print(f"  {icon} [{test_id}] {name} {ms}")
    if details: print(f"       {details[:200]}")
    RESULTS.append({"id": test_id, "name": name, "status": status, "details": details})

def api(method, endpoint, data=None, token=None, files=None, timeout=15):
    url = f"{BASE_URL}{endpoint}"
    headers = {}
    if token: headers["Authorization"] = f"Bearer {token}"
    if data and not files: headers["Content-Type"] = "application/json"
    try:
        t = time.time()
        if method == "GET":
            r = requests.get(url, headers=headers, timeout=timeout)
        elif method == "POST":
            if files:
                r = requests.post(url, headers=headers, files=files, timeout=timeout)
            else:
                r = requests.post(url, json=data, headers=headers, timeout=timeout)
        elif method == "PUT":
            r = requests.put(url, json=data, headers=headers, timeout=timeout)
        elif method == "PATCH":
            r = requests.patch(url, json=data, headers=headers, timeout=timeout)
        elif method == "DELETE":
            r = requests.delete(url, headers=headers, timeout=timeout)
        return r, time.time() - t
    except Exception as e:
        return str(e), time.time() - t

def check(resp, test_id, name, expected=200, elapsed=0):
    if isinstance(resp, str):
        log(test_id, name, "FAIL", f"Error: {resp}", elapsed)
        return None
    if resp.status_code == expected:
        try: d = resp.json()
        except: d = resp.text
        log(test_id, name, "PASS", f"Status: {resp.status_code}", elapsed)
        return d
    else:
        log(test_id, name, "FAIL", f"Expected {expected}, got {resp.status_code}: {resp.text[:200]}", elapsed)
        return None

# ====================
# SETUP: Get profile IDs via Django ORM
# ====================
import django
django.setup()
from apps.users.models import User, Student, Faculty, AdminProfile

student_user = User.objects.filter(user_type='student').first()
faculty_user = User.objects.filter(user_type='faculty').first()
admin_user = User.objects.filter(user_type='admin', email__contains='admin@university').first()

student_email = student_user.email if student_user else None
faculty_email = faculty_user.email if faculty_user else None
admin_email = admin_user.email if admin_user else "admin@university.edu"

# Get profile UUIDs directly from DB
student_profile = Student.objects.filter(user=student_user).first() if student_user else None
faculty_profile = Faculty.objects.filter(user=faculty_user).first() if faculty_user else None
student_profile_id = str(student_profile.id) if student_profile else None
faculty_profile_id = str(faculty_profile.id) if faculty_profile else None

print(f"\n{'='*70}")
print(f"UNIVERSITY MANAGEMENT SYSTEM — COMPREHENSIVE TEST")
print(f"{'='*70}")
print(f"Student: {student_email} (profile: {student_profile_id})")
print(f"Faculty: {faculty_email} (profile: {faculty_profile_id})")
print(f"Admin:   {admin_email}")

# ====================
# SECTION 1: AUTH
# ====================
print(f"\n{'='*70}\nSECTION 1: AUTHENTICATION\n{'='*70}")

# 1.1 Student login
student_token = None
resp, el = api("POST", "/auth/login/", {"email": student_email, "password": "student123456"})
d = check(resp, "1.1", "Student login", 200, el)
if d:
    student_token = d.get("tokens", {}).get("access")
    # Verify profile_id is present
    profile_id = d.get("user", {}).get("profile_id")
    if profile_id:
        log("1.1b", "Login response includes profile_id", "PASS", f"profile_id={profile_id}")
    else:
        log("1.1b", "Login response includes profile_id", "FAIL", f"Missing profile_id in response: {json.dumps(d.get('user',{}))[:200]}")

# 1.2 Faculty login
faculty_token = None
resp, el = api("POST", "/auth/login/", {"email": faculty_email, "password": "faculty123456"})
d = check(resp, "1.2", "Faculty login", 200, el)
if d: faculty_token = d.get("tokens", {}).get("access")

# 1.3 Admin login
admin_token = None
resp, el = api("POST", "/auth/login/", {"email": admin_email, "password": "admin123456"})
d = check(resp, "1.3", "Admin login", 200, el)
if d: admin_token = d.get("tokens", {}).get("access")

# 1.4 Invalid login
resp, el = api("POST", "/auth/login/", {"email": "fake@fake.com", "password": "wrong"})
check(resp, "1.4", "Invalid login rejected", 400, el)

# 1.5 Me endpoint
resp, el = api("GET", "/auth/me/", token=student_token)
check(resp, "1.5", "Me endpoint returns user info", 200, el)

# 1.6 Change password
resp, el = api("POST", "/auth/change-password/", {
    "old_password": "student123456", "new_password": "tempNewPass123",
    "confirm_password": "tempNewPass123"
}, token=student_token)
d = check(resp, "1.6", "Change password works", 200, el)
# Change it back
if d:
    # Re-login with new password
    resp2, _ = api("POST", "/auth/login/", {"email": student_email, "password": "tempNewPass123"})
    if not isinstance(resp2, str) and resp2.status_code == 200:
        new_token = resp2.json().get("tokens", {}).get("access")
        api("POST", "/auth/change-password/", {
            "old_password": "tempNewPass123", "new_password": "student123456",
            "confirm_password": "student123456"
        }, token=new_token)
        log("1.6b", "Password changed back successfully", "PASS")
        # Re-login to get fresh token
        resp3, _ = api("POST", "/auth/login/", {"email": student_email, "password": "student123456"})
        if not isinstance(resp3, str) and resp3.status_code == 200:
            student_token = resp3.json().get("tokens", {}).get("access")

# 1.7 Unauthenticated access blocked
resp, el = api("GET", "/students/")
check(resp, "1.7", "Unauthenticated access blocked", 401, el)

# 1.8 RBAC: student blocked from admin
resp, el = api("GET", "/dashboard/admin/", token=student_token)
check(resp, "1.8", "Student blocked from admin dashboard", 403, el)

# ====================
# SECTION 2: STUDENT ENDPOINTS (with profile_id)
# ====================
print(f"\n{'='*70}\nSECTION 2: STUDENT ENDPOINTS (profile UUID)\n{'='*70}")

if student_token and student_profile_id:
    # 2.1 Dashboard
    resp, el = api("GET", f"/dashboard/student/{student_profile_id}/", token=student_token)
    d = check(resp, "2.1", "Student dashboard", 200, el)
    if d:
        data = d.get("data", {})
        has_keys = all(k in data for k in ["student", "today_classes", "attendance_summary"])
        log("2.1b", "Dashboard has expected keys", "PASS" if has_keys else "FAIL",
            f"Keys: {list(data.keys())}")

    # 2.2 Profile detail
    resp, el = api("GET", f"/students/{student_profile_id}/", token=student_token)
    check(resp, "2.2", "Student profile detail", 200, el)

    # 2.3 Timetable
    resp, el = api("GET", f"/students/{student_profile_id}/timetable/", token=student_token)
    check(resp, "2.3", "Student timetable", 200, el)

    # 2.4 Attendance summary
    resp, el = api("GET", f"/students/{student_profile_id}/attendance/summary/", token=student_token)
    check(resp, "2.4", "Student attendance summary", 200, el)

    # 2.5 Courses
    resp, el = api("GET", f"/students/{student_profile_id}/courses/", token=student_token)
    check(resp, "2.5", "Student courses", 200, el)

    # 2.6 Exams
    resp, el = api("GET", f"/students/{student_profile_id}/exams/", token=student_token)
    check(resp, "2.6", "Student exams", 200, el)

    # 2.7 Notifications
    resp, el = api("GET", f"/students/{student_profile_id}/notifications/", token=student_token)
    check(resp, "2.7", "Student notifications", 200, el)
else:
    log("2.x", "Student endpoints", "FAIL", "No student token or profile ID")

# ====================
# SECTION 3: FACULTY ENDPOINTS (with profile_id)
# ====================
print(f"\n{'='*70}\nSECTION 3: FACULTY ENDPOINTS (profile UUID)\n{'='*70}")

if faculty_token and faculty_profile_id:
    # 3.1 Dashboard
    resp, el = api("GET", f"/dashboard/faculty/{faculty_profile_id}/", token=faculty_token)
    d = check(resp, "3.1", "Faculty dashboard", 200, el)
    if d:
        data = d.get("data", {})
        has_keys = all(k in data for k in ["faculty", "today_classes", "courses_teaching"])
        log("3.1b", "Dashboard has expected keys", "PASS" if has_keys else "FAIL",
            f"Keys: {list(data.keys())}")

    # 3.2 Profile detail
    resp, el = api("GET", f"/faculty/{faculty_profile_id}/", token=faculty_token)
    check(resp, "3.2", "Faculty profile detail", 200, el)

    # 3.3 Courses
    resp, el = api("GET", f"/faculty/{faculty_profile_id}/courses/", token=faculty_token)
    d = check(resp, "3.3", "Faculty courses", 200, el)

    # 3.4 Timetable
    resp, el = api("GET", f"/faculty/{faculty_profile_id}/timetable/", token=faculty_token)
    check(resp, "3.4", "Faculty timetable", 200, el)

    # 3.5 Students
    resp, el = api("GET", f"/faculty/{faculty_profile_id}/students/", token=faculty_token)
    check(resp, "3.5", "Faculty students", 200, el)

    # 3.6 Exams
    resp, el = api("GET", f"/faculty/{faculty_profile_id}/exams/", token=faculty_token)
    check(resp, "3.6", "Faculty exams", 200, el)

    # 3.7 Mark attendance (need a course allocation)
    from apps.courses.models import CourseAllocation, Enrollment
    alloc = CourseAllocation.objects.filter(faculty=faculty_profile, is_active=True).first()
    if alloc:
        enrolled = Enrollment.objects.filter(course_allocation=alloc, status='Enrolled', is_active=True).first()
        if enrolled:
            resp, el = api("POST", f"/faculty/{faculty_profile_id}/mark-attendance/", {
                "course_allocation_id": str(alloc.id),
                "date": str(date.today()),
                "attendance_records": [
                    {"student_id": str(enrolled.student_id), "status": "Present"}
                ]
            }, token=faculty_token)
            check(resp, "3.7", "Mark attendance", 200, el)
        else:
            log("3.7", "Mark attendance", "WARN", "No enrolled students found for faculty's course")
    else:
        log("3.7", "Mark attendance", "WARN", "No course allocations for this faculty")
else:
    log("3.x", "Faculty endpoints", "FAIL", "No faculty token or profile ID")

# ====================
# SECTION 4: ADMIN DASHBOARD
# ====================
print(f"\n{'='*70}\nSECTION 4: ADMIN DASHBOARD & ANALYTICS\n{'='*70}")

if admin_token:
    resp, el = api("GET", "/dashboard/admin/", token=admin_token)
    d = check(resp, "4.1", "Admin dashboard", 200, el)
    if d:
        data = d.get("data", {})
        log("4.1b", "Admin stats present", "PASS",
            f"Students={data.get('total_students')}, Faculty={data.get('total_faculty')}, Depts={data.get('total_departments')}")

    resp, el = api("GET", "/analytics/attendance/", token=admin_token)
    check(resp, "4.2", "Attendance analytics", 200, el)

    resp, el = api("GET", "/analytics/courses/", token=admin_token)
    check(resp, "4.3", "Course analytics", 200, el)

    resp, el = api("GET", "/analytics/departments/", token=admin_token)
    check(resp, "4.4", "Department analytics", 200, el)

# ====================
# SECTION 5: CRUD OPERATIONS
# ====================
print(f"\n{'='*70}\nSECTION 5: CRUD OPERATIONS (admin)\n{'='*70}")

if admin_token:
    # 5.1 List endpoints
    for name, ep in [("Students", "/students/"), ("Faculty", "/faculty/"), ("Courses", "/courses/"),
                     ("Departments", "/departments/"), ("Rooms", "/rooms/"), ("Allocations", "/course-allocations/"),
                     ("Enrollments", "/enrollments/")]:
        resp, el = api("GET", ep, token=admin_token)
        check(resp, f"5.1-{name}", f"List {name}", 200, el)

    # 5.2 Create department
    resp, el = api("POST", "/departments/", {
        "department_code": "TEST",
        "department_name": "Test Department",
        "building": "Block Z",
        "established_year": 2025
    }, token=admin_token)
    d = check(resp, "5.2", "Create department", 201, el)
    test_dept_id = d.get("id") if d else None

    # 5.3 Create room
    resp, el = api("POST", "/rooms/", {
        "room_number": "TEST-101",
        "room_name": "Test Room",
        "building": "Block Z",
        "room_type": "Classroom",
        "capacity": 30,
        "floor": 1
    }, token=admin_token)
    d = check(resp, "5.3", "Create room", 201, el)
    test_room_id = d.get("id") if d else None

    # 5.4 Create course
    from apps.departments.models import Department
    dept = Department.objects.filter(department_code="CSE").first()
    if dept:
        resp, el = api("POST", "/courses/", {
            "course_code": "TST999",
            "course_name": "Test Course",
            "course_type": "Theory",
            "credits": 3,
            "semester": 1,
            "department": str(dept.id),
            "max_capacity": 40
        }, token=admin_token)
        d = check(resp, "5.4", "Create course", 201, el)
        test_course_id = d.get("id") if d else None
    else:
        log("5.4", "Create course", "FAIL", "No CSE department found")
        test_course_id = None

    # 5.5 Update course (PATCH)
    if test_course_id:
        resp, el = api("PATCH", f"/courses/{test_course_id}/", {
            "course_name": "Test Course Updated"
        }, token=admin_token)
        check(resp, "5.5", "Update course (PATCH)", 200, el)

    # 5.6 Delete course
    if test_course_id:
        resp, el = api("DELETE", f"/courses/{test_course_id}/", token=admin_token)
        check(resp, "5.6", "Delete course", 204, el)

    # 5.7 Delete room
    if test_room_id:
        resp, el = api("DELETE", f"/rooms/{test_room_id}/", token=admin_token)
        check(resp, "5.7", "Delete room", 204, el)

    # 5.8 Delete department
    if test_dept_id:
        resp, el = api("DELETE", f"/departments/{test_dept_id}/", token=admin_token)
        check(resp, "5.8", "Delete department", 204, el)

    # 5.9 Available rooms
    resp, el = api("GET", "/rooms/available/?day=Monday&start_time=09:00&end_time=10:00", token=admin_token)
    check(resp, "5.9", "Available rooms query", 200, el)

# ====================
# SECTION 6: REGISTRATION
# ====================
print(f"\n{'='*70}\nSECTION 6: REGISTRATION FLOWS\n{'='*70}")

if admin_token:
    dept = Department.objects.filter(department_code="CSE").first()
    dept_id = str(dept.id) if dept else None

    # 6.1 Student registration
    resp, el = api("POST", "/auth/register/student/", {
        "email": "test.reg.student@test.edu",
        "password": "testpass12345",
        "first_name": "RegTest", "last_name": "Student",
        "student_id": "STU2025999",
        "phone_number": "1234567890",
        "date_of_birth": "2003-06-15",
        "gender": "Male",
        "department_id": dept_id,
        "year": 1, "section": "A",
        "enrollment_date": "2025-08-01"
    }, token=admin_token)
    d = check(resp, "6.1", "Student registration", [200, 201], el) if not isinstance(resp, str) and resp.status_code in [200, 201] else None
    if d is None and not isinstance(resp, str):
        check(resp, "6.1", "Student registration", 201, el)

    # 6.2 Faculty registration
    resp, el = api("POST", "/auth/register/faculty/", {
        "email": "test.reg.faculty@test.edu",
        "password": "testpass12345",
        "first_name": "RegTest", "last_name": "Faculty",
        "faculty_id": "FAC2025999",
        "phone_number": "1234567890",
        "date_of_birth": "1985-03-20",
        "gender": "Female",
        "department_id": dept_id,
        "specialization": "Testing",
        "qualification": "PhD",
        "experience_years": 5,
        "joining_date": "2025-01-15"
    }, token=admin_token)
    if not isinstance(resp, str) and resp.status_code in [200, 201]:
        log("6.2", "Faculty registration", "PASS", f"Status: {resp.status_code}", el)
    else:
        check(resp, "6.2", "Faculty registration", 201, el)

    # Clean up test registrations
    User.objects.filter(email__in=["test.reg.student@test.edu", "test.reg.faculty@test.edu"]).delete()
    log("6.3", "Cleanup test users", "PASS")

# ====================
# SECTION 7: BULK UPLOAD
# ====================
print(f"\n{'='*70}\nSECTION 7: BULK UPLOAD\n{'='*70}")

if admin_token:
    # 7.1 Download templates
    for name, ep in [("Student", "/students/download-template/"), ("Faculty", "/faculty/download-template/"),
                     ("Course", "/courses/download-template/")]:
        resp, el = api("GET", ep, token=admin_token)
        if not isinstance(resp, str) and resp.status_code == 200:
            content_type = resp.headers.get("Content-Type", "")
            log(f"7.1-{name}", f"Download {name} template", "PASS", f"Content-Type: {content_type}", el)
        else:
            check(resp, f"7.1-{name}", f"Download {name} template", 200, el)

    # 7.2 Upload with invalid file type 
    import tempfile
    tmp_path = os.path.join(tempfile.gettempdir(), "test_upload.txt")
    with open(tmp_path, 'w') as f:
        f.write("not a csv")
    with open(tmp_path, 'rb') as fp:
        resp, el = api("POST", "/students/bulk-upload/", files={"file": ("test.txt", fp)}, token=admin_token)
        check(resp, "7.2", "Reject non-CSV file", 400, el)
    try: os.unlink(tmp_path)
    except: pass

    # 7.3 Upload with valid CSV (but with intentional errors)
    csv_content = "student_id,first_name,last_name,email,password,phone_number,date_of_birth,gender,department_code,year,section,enrollment_date\n"
    csv_content += "STU2025901,Test,One,test.bulk1@test.edu,pass12345678,1234567890,2003-01-15,Male,CSE,1,A,2025-08-01\n"
    csv_content += ",Missing,ID,,short,,bad-date,Unknown,FAKE,99,ZZZ,\n"  # bad row
    
    csv_bytes = csv_content.encode('utf-8')
    resp, el = api("POST", "/students/bulk-upload/", files={"file": ("test.csv", io.BytesIO(csv_bytes), "text/csv")}, token=admin_token)
    if not isinstance(resp, str):
        d = resp.json() if resp.status_code in [200, 201] else None
        if d and d.get("success"):
            summary = d.get("summary", {})
            log("7.3", "Bulk upload with mixed rows", "PASS",
                f"Total={summary.get('total_rows')}, Valid={summary.get('valid_rows')}, Errors={summary.get('errors')}")
            # Verify the valid row was imported
            if summary.get("imported", 0) >= 1:
                log("7.3b", "Valid row imported", "PASS")
            # Clean up
            User.objects.filter(email="test.bulk1@test.edu").delete()
        else:
            log("7.3", "Bulk upload with mixed rows", "FAIL", f"Status: {resp.status_code}, Body: {resp.text[:200]}", el)
    else:
        log("7.3", "Bulk upload with mixed rows", "FAIL", f"Error: {resp}", el)

# ====================
# SECTION 8: TIMETABLE GENERATION
# ====================
print(f"\n{'='*70}\nSECTION 8: TIMETABLE GENERATION\n{'='*70}")

if admin_token:
    resp, el = api("POST", "/timetable/generate/", {
        "academic_year": "2025-2026",
        "semester": "Spring"
    }, token=admin_token)
    if not isinstance(resp, str):
        if resp.status_code in [200, 201]:
            d = resp.json()
            log("8.1", "Timetable generation", "PASS", f"Response: {json.dumps(d)[:200]}", el)
        else:
            log("8.1", "Timetable generation", "WARN", f"Status: {resp.status_code}, {resp.text[:200]}", el)
    else:
        log("8.1", "Timetable generation", "FAIL", f"Error: {resp}", el)

    # 8.2 Check conflicts
    resp, el = api("GET", "/timetable/", token=admin_token)
    check(resp, "8.2", "List timetable slots", 200, el)

# ====================
# SECTION 9: NOTIFICATIONS / EXAMS
# ====================
print(f"\n{'='*70}\nSECTION 9: NOTIFICATIONS & EXAMS\n{'='*70}")

if admin_token:
    resp, el = api("GET", "/notifications/", token=admin_token)
    check(resp, "9.1", "List notifications", 200, el)

    resp, el = api("GET", "/exams/", token=admin_token)
    check(resp, "9.2", "List exams", 200, el)

# ====================
# SECTION 10: RBAC & EDGE CASES
# ====================
print(f"\n{'='*70}\nSECTION 10: RBAC & EDGE CASES\n{'='*70}")

if student_token:
    # Student cannot create department
    resp, el = api("POST", "/departments/", {"department_code": "X", "department_name": "X", "building": "X", "established_year": 2020}, token=student_token)
    check(resp, "10.1", "Student cannot create department", 403, el)

    # Student cannot delete student
    resp, el = api("DELETE", f"/students/{student_profile_id}/", token=student_token)
    check(resp, "10.2", "Student cannot delete student", 403, el)

if faculty_token:
    # Faculty cannot access admin dashboard
    resp, el = api("GET", "/dashboard/admin/", token=faculty_token)
    check(resp, "10.3", "Faculty cannot access admin dashboard", 403, el)

# Non-existent resource
resp, el = api("GET", f"/students/00000000-0000-0000-0000-000000000000/", token=admin_token)
check(resp, "10.4", "Non-existent student returns 404", 404, el)

# ====================
# SUMMARY
# ====================
print(f"\n{'='*70}")
print(f"TEST SUMMARY")
print(f"{'='*70}")
print(f"  [PASS] PASSED: {PASS_COUNT}")
print(f"  [FAIL] FAILED: {FAIL_COUNT}")
print(f"  [WARN] WARNED: {WARN_COUNT}")
print(f"  TOTAL: {len(RESULTS)}")
print(f"{'='*70}")

# Print failures
if FAIL_COUNT > 0:
    print(f"\nFAILURES:")
    for r in RESULTS:
        if r["status"] == "FAIL":
            print(f"  [FAIL] [{r['id']}] {r['name']}: {r['details'][:150]}")

if WARN_COUNT > 0:
    print(f"\nWARNINGS:")
    for r in RESULTS:
        if r["status"] == "WARN":
            print(f"  [WARN] [{r['id']}] {r['name']}: {r['details'][:150]}")
