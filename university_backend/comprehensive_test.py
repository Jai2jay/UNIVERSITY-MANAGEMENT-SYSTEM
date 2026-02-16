"""
Comprehensive API Test Script for University Management System.
Tests all endpoints for authentication, student, faculty, admin, and cross-cutting functionality.
"""
import os
import sys
import json
import time
import requests
from datetime import datetime

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

BASE_URL = "http://localhost:8000/api"
RESULTS = []
PASS_COUNT = 0
FAIL_COUNT = 0
WARN_COUNT = 0

def log_result(test_id, test_name, status, details="", response_time=0):
    global PASS_COUNT, FAIL_COUNT, WARN_COUNT
    icon = {"PASS": "✅", "FAIL": "❌", "WARN": "⚠️"}.get(status, "?")
    if status == "PASS": PASS_COUNT += 1
    elif status == "FAIL": FAIL_COUNT += 1
    else: WARN_COUNT += 1
    result = {
        "test_id": test_id,
        "name": test_name,
        "status": status,
        "details": details,
        "response_time_ms": response_time
    }
    RESULTS.append(result)
    print(f"  {icon} [{test_id}] {test_name}: {status} ({response_time}ms)")
    if details:
        for line in details.split('\n')[:3]:
            print(f"      {line}")

def api_call(method, endpoint, data=None, token=None, timeout=15):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    url = f"{BASE_URL}{endpoint}"
    start = time.time()
    try:
        if method == "GET":
            resp = requests.get(url, headers=headers, timeout=timeout)
        elif method == "POST":
            resp = requests.post(url, json=data, headers=headers, timeout=timeout)
        elif method == "PUT":
            resp = requests.put(url, json=data, headers=headers, timeout=timeout)
        elif method == "PATCH":
            resp = requests.patch(url, json=data, headers=headers, timeout=timeout)
        elif method == "DELETE":
            resp = requests.delete(url, headers=headers, timeout=timeout)
        else:
            return None, 0
        elapsed = int((time.time() - start) * 1000)
        return resp, elapsed
    except Exception as e:
        elapsed = int((time.time() - start) * 1000)
        return str(e), elapsed

# ============================================
# SECTION 1: AUTHENTICATION TESTS
# ============================================
print("\n" + "="*70)
print("SECTION 1: AUTHENTICATION SYSTEM TESTING")
print("="*70)

# Test 1.1: Frontend serving
print("\n--- Test 1.1: Frontend & Backend Availability ---")
try:
    r = requests.get("http://localhost:3000", timeout=10)
    log_result("1.1a", "Frontend responds on port 3000", 
               "PASS" if r.status_code == 200 else "FAIL",
               f"Status: {r.status_code}, Content-Length: {len(r.text)}", 0)
except Exception as e:
    log_result("1.1a", "Frontend responds on port 3000", "FAIL", str(e), 0)

try:
    r = requests.get(f"{BASE_URL}/auth/login/", timeout=10)
    log_result("1.1b", "Backend API responds on port 8000",
               "PASS" if r.status_code in [200, 405] else "FAIL",
               f"Status: {r.status_code} (405 expected for GET on POST-only endpoint)", 0)
except Exception as e:
    log_result("1.1b", "Backend API responds on port 8000", "FAIL", str(e), 0)

# Test 1.2: Student Login
print("\n--- Test 1.2: Login Flows ---")

# First, get a student email from database
import django
django.setup()
from apps.users.models import User, Student, Faculty, AdminProfile

# Find actual test users
student_user = User.objects.filter(user_type='student').first()
faculty_user = User.objects.filter(user_type='faculty').first()
admin_user = User.objects.filter(user_type='admin', email__contains='admin@university').first()

student_email = student_user.email if student_user else None
faculty_email = faculty_user.email if faculty_user else None
admin_email = admin_user.email if admin_user else None

print(f"  Test accounts: Student={student_email}, Faculty={faculty_email}, Admin={admin_email}")

# Test Student Login
student_token = None
student_refresh = None
student_info = None
if student_email:
    resp, elapsed = api_call("POST", "/auth/login/", {"email": student_email, "password": "student123456"})
    if isinstance(resp, str):
        log_result("1.2a", "Student login", "FAIL", f"Error: {resp}", elapsed)
    else:
        data = resp.json()
        if resp.status_code == 200 and data.get('success'):
            student_token = data['tokens']['access']
            student_refresh = data['tokens']['refresh']
            student_info = data.get('user', {})
            log_result("1.2a", "Student login", "PASS",
                       f"user_type={data.get('user_type')}, user_id={student_info.get('id')}", elapsed)
        else:
            log_result("1.2a", "Student login", "FAIL",
                       f"Status: {resp.status_code}, Body: {json.dumps(data)[:200]}", elapsed)

# Test Faculty Login
faculty_token = None
faculty_refresh = None
faculty_info = None
if faculty_email:
    resp, elapsed = api_call("POST", "/auth/login/", {"email": faculty_email, "password": "faculty123456"})
    if isinstance(resp, str):
        log_result("1.2b", "Faculty login", "FAIL", f"Error: {resp}", elapsed)
    else:
        data = resp.json()
        if resp.status_code == 200 and data.get('success'):
            faculty_token = data['tokens']['access']
            faculty_refresh = data['tokens']['refresh']
            faculty_info = data.get('user', {})
            log_result("1.2b", "Faculty login", "PASS",
                       f"user_type={data.get('user_type')}, user_id={faculty_info.get('id')}", elapsed)
        else:
            log_result("1.2b", "Faculty login", "FAIL",
                       f"Status: {resp.status_code}, Body: {json.dumps(data)[:200]}", elapsed)

# Test Admin Login
admin_token = None
admin_refresh = None
admin_info = None
if admin_email:
    resp, elapsed = api_call("POST", "/auth/login/", {"email": admin_email, "password": "admin123456"})
    if isinstance(resp, str):
        log_result("1.2c", "Admin login", "FAIL", f"Error: {resp}", elapsed)
    else:
        data = resp.json()
        if resp.status_code == 200 and data.get('success'):
            admin_token = data['tokens']['access']
            admin_refresh = data['tokens']['refresh']
            admin_info = data.get('user', {})
            log_result("1.2c", "Admin login", "PASS",
                       f"user_type={data.get('user_type')}, user_id={admin_info.get('id')}", elapsed)
        else:
            log_result("1.2c", "Admin login", "FAIL",
                       f"Status: {resp.status_code}, Body: {json.dumps(data)[:200]}", elapsed)

# Test 1.3: Invalid login
print("\n--- Test 1.3: Invalid Login ---")
resp, elapsed = api_call("POST", "/auth/login/", {"email": "wrong@test.com", "password": "wrongpass"})
if isinstance(resp, str):
    log_result("1.3", "Invalid login rejected", "FAIL", f"Error: {resp}", elapsed)
else:
    if resp.status_code in [400, 401]:
        log_result("1.3", "Invalid login rejected", "PASS",
                   f"Status: {resp.status_code}", elapsed)
    else:
        log_result("1.3", "Invalid login rejected", "FAIL",
                   f"Unexpected status: {resp.status_code}", elapsed)

# Test 1.4: Token Refresh
print("\n--- Test 1.4: Token Refresh ---")
if student_refresh:
    resp, elapsed = api_call("POST", "/auth/refresh-token/", {"refresh": student_refresh})
    if isinstance(resp, str):
        log_result("1.4a", "Token refresh works", "FAIL", f"Error: {resp}", elapsed)
    else:
        data = resp.json()
        if resp.status_code == 200 and data.get('success'):
            new_token = data.get('tokens', {}).get('access')
            log_result("1.4a", "Token refresh works", "PASS",
                       f"New token received: {bool(new_token)}", elapsed)
            # Update student token
            if new_token:
                student_token = new_token
        else:
            log_result("1.4a", "Token refresh works", "FAIL",
                       f"Status: {resp.status_code}, Body: {json.dumps(data)[:200]}", elapsed)
    
    # Test invalid refresh token
    resp, elapsed = api_call("POST", "/auth/refresh-token/", {"refresh": "invalid_token_abc123"})
    if isinstance(resp, str):
        log_result("1.4b", "Invalid refresh token rejected", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("1.4b", "Invalid refresh token rejected",
                   "PASS" if resp.status_code in [400, 401] else "FAIL",
                   f"Status: {resp.status_code}", elapsed)

# Test 1.5: /me endpoint 
print("\n--- Test 1.5: Me Endpoint ---")
if student_token:
    resp, elapsed = api_call("GET", "/auth/me/", token=student_token)
    if isinstance(resp, str):
        log_result("1.5", "Me endpoint returns user info", "FAIL", f"Error: {resp}", elapsed)
    else:
        data = resp.json()
        if resp.status_code == 200:
            user = data.get('user', {})
            log_result("1.5", "Me endpoint returns user info", "PASS",
                       f"email={user.get('email')}, type={user.get('user_type')}", elapsed)
        else:
            log_result("1.5", "Me endpoint returns user info", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test: Unauthenticated access
print("\n--- Test 1.6: Protected endpoint without token ---")
resp, elapsed = api_call("GET", "/auth/me/")
if isinstance(resp, str):
    log_result("1.6", "Protected endpoint rejects unauthenticated", "FAIL", f"Error: {resp}", elapsed)
else:
    log_result("1.6", "Protected endpoint rejects unauthenticated",
               "PASS" if resp.status_code == 401 else "FAIL",
               f"Status: {resp.status_code}", elapsed)


# ============================================
# SECTION 2: STUDENT FUNCTIONALITY
# ============================================
print("\n" + "="*70)
print("SECTION 2: STUDENT FUNCTIONALITY TESTING")
print("="*70)

# Get student profile ID
student_id = None
if student_info:
    student_id = student_info.get('id')

# Test 2.1: Student Dashboard
print("\n--- Test 2.1: Student Dashboard ---")
if student_token and student_id:
    resp, elapsed = api_call("GET", f"/dashboard/student/{student_id}/", token=student_token)
    if isinstance(resp, str):
        log_result("2.1", "Student dashboard loads", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            keys = list(data.keys()) if isinstance(data, dict) else []
            log_result("2.1", "Student dashboard loads", "PASS",
                       f"Response keys: {keys[:10]}", elapsed)
        else:
            log_result("2.1", "Student dashboard loads", "FAIL",
                       f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)
else:
    log_result("2.1", "Student dashboard loads", "FAIL", "No student token/ID available")

# Test 2.2: Student Profile  
print("\n--- Test 2.2: Student Profile ---")
if student_token:
    # Try /students/ endpoint
    resp, elapsed = api_call("GET", f"/students/", token=student_token)
    if isinstance(resp, str):
        log_result("2.2a", "Students list endpoint", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("2.2a", "Students list endpoint",
                   "PASS" if resp.status_code == 200 else "WARN",
                   f"Status: {resp.status_code}", elapsed)
    
    # Try individual student
    student_profile = Student.objects.filter(user=student_user).first()
    if student_profile:
        resp, elapsed = api_call("GET", f"/students/{student_profile.id}/", token=student_token)
        if isinstance(resp, str):
            log_result("2.2b", "Student profile detail", "FAIL", f"Error: {resp}", elapsed)
        else:
            if resp.status_code == 200:
                data = resp.json()
                log_result("2.2b", "Student profile detail", "PASS",
                           f"Keys: {list(data.keys())[:8]}", elapsed)
            else:
                log_result("2.2b", "Student profile detail", "FAIL",
                           f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)

# Test 2.3: Student Timetable
print("\n--- Test 2.3: Student Timetable ---")
if student_token and student_id:
    resp, elapsed = api_call("GET", f"/timetable/student/{student_id}/", token=student_token)
    if isinstance(resp, str):
        log_result("2.3", "Student timetable", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = len(data) if isinstance(data, list) else len(data.get('timetable', data.get('results', [])))
            log_result("2.3", "Student timetable", "PASS",
                       f"Entries: {count}", elapsed)
        else:
            log_result("2.3", "Student timetable", "WARN",
                       f"Status: {resp.status_code} (may be empty if no timetable generated)", elapsed)

# Test 2.4: Student Attendance
print("\n--- Test 2.4: Student Attendance ---")
if student_token and student_id:
    resp, elapsed = api_call("GET", f"/attendance/student/{student_id}/summary/", token=student_token)
    if isinstance(resp, str):
        log_result("2.4", "Student attendance summary", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            log_result("2.4", "Student attendance summary", "PASS",
                       f"Response: {json.dumps(data)[:200]}", elapsed)
        else:
            log_result("2.4", "Student attendance summary", "WARN",
                       f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)

# Test 2.5: Student Courses / Enrollments
print("\n--- Test 2.5: Student Courses ---")
if student_token and student_id:
    resp, elapsed = api_call("GET", f"/students/{student_id}/courses/", token=student_token)
    if isinstance(resp, str):
        log_result("2.5", "Student courses", "FAIL", f"Error: {resp}", elapsed) 
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = len(data) if isinstance(data, list) else len(data.get('courses', data.get('results', [])))
            log_result("2.5", "Student courses", "PASS", f"Courses: {count}", elapsed)
        else:
            log_result("2.5", "Student courses", "WARN",
                       f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)

# Test 2.6: Student Exams
print("\n--- Test 2.6: Student Exams ---")
if student_token and student_id:
    resp, elapsed = api_call("GET", f"/exams/student/{student_id}/", token=student_token)
    if isinstance(resp, str):
        log_result("2.6", "Student exams", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            log_result("2.6", "Student exams", "PASS",
                       f"Response: {json.dumps(data)[:200]}", elapsed)
        else:
            log_result("2.6", "Student exams", "WARN",
                       f"Status: {resp.status_code} (may have no exams)", elapsed)

# Test 2.7: Student Notifications
print("\n--- Test 2.7: Student Notifications ---")
if student_token and student_id:
    resp, elapsed = api_call("GET", f"/notifications/", token=student_token)
    if isinstance(resp, str):
        log_result("2.7", "Student notifications", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = len(data) if isinstance(data, list) else len(data.get('results', data.get('notifications', [])))
            log_result("2.7", "Student notifications", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("2.7", "Student notifications", "WARN",
                       f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)


# ============================================
# SECTION 3: FACULTY FUNCTIONALITY
# ============================================
print("\n" + "="*70)
print("SECTION 3: FACULTY FUNCTIONALITY TESTING")
print("="*70)

faculty_id = None
if faculty_info:
    faculty_id = faculty_info.get('id')

# Test 3.1: Faculty Dashboard
print("\n--- Test 3.1: Faculty Dashboard ---")
if faculty_token and faculty_id:
    resp, elapsed = api_call("GET", f"/dashboard/faculty/{faculty_id}/", token=faculty_token)
    if isinstance(resp, str):
        log_result("3.1", "Faculty dashboard loads", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            log_result("3.1", "Faculty dashboard loads", "PASS",
                       f"Keys: {list(data.keys())[:10]}", elapsed)
        else:
            log_result("3.1", "Faculty dashboard loads", "FAIL",
                       f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)

# Test 3.2: Faculty Courses
print("\n--- Test 3.2: Faculty Courses ---")
if faculty_token:
    resp, elapsed = api_call("GET", f"/courses/faculty/{faculty_id}/", token=faculty_token)
    if isinstance(resp, str):
        # Try alternative endpoint
        resp, elapsed = api_call("GET", f"/faculty/{faculty_id}/courses/", token=faculty_token)
    if isinstance(resp, str):
        log_result("3.2", "Faculty courses", "FAIL", f"Error: {resp}", elapsed)
    else:
        status_ok = resp.status_code == 200
        log_result("3.2", "Faculty courses", "PASS" if status_ok else "WARN",
                   f"Status: {resp.status_code}", elapsed)

# Test 3.3: Faculty Timetable
print("\n--- Test 3.3: Faculty Timetable ---")
if faculty_token and faculty_id:
    resp, elapsed = api_call("GET", f"/timetable/faculty/{faculty_id}/", token=faculty_token)
    if isinstance(resp, str):
        log_result("3.3", "Faculty timetable", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("3.3", "Faculty timetable",
                   "PASS" if resp.status_code == 200 else "WARN",
                   f"Status: {resp.status_code}", elapsed)

# Test 3.4: Faculty Exams
print("\n--- Test 3.4: Faculty Exams ---")
if faculty_token and faculty_id:
    resp, elapsed = api_call("GET", f"/exams/faculty/{faculty_id}/", token=faculty_token)
    if isinstance(resp, str):
        log_result("3.4", "Faculty exams", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("3.4", "Faculty exams",
                   "PASS" if resp.status_code == 200 else "WARN",
                   f"Status: {resp.status_code}", elapsed)

# Test 3.5: Mark Attendance endpoint availability
print("\n--- Test 3.5: Mark Attendance Endpoint ---")
if faculty_token:
    resp, elapsed = api_call("GET", f"/attendance/courses/", token=faculty_token)
    if isinstance(resp, str):
        log_result("3.5", "Attendance courses endpoint", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("3.5", "Attendance courses endpoint",
                   "PASS" if resp.status_code == 200 else "WARN",
                   f"Status: {resp.status_code}", elapsed)


# ============================================
# SECTION 4: ADMIN FUNCTIONALITY
# ============================================
print("\n" + "="*70)
print("SECTION 4: ADMIN FUNCTIONALITY TESTING")
print("="*70)

# Test 4.1: Admin Dashboard
print("\n--- Test 4.1: Admin Dashboard ---")
if admin_token:
    resp, elapsed = api_call("GET", "/dashboard/admin/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.1", "Admin dashboard", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            log_result("4.1", "Admin dashboard", "PASS",
                       f"Keys: {list(data.keys())[:10]}", elapsed)
        else:
            log_result("4.1", "Admin dashboard", "FAIL",
                       f"Status: {resp.status_code}, Body: {resp.text[:200]}", elapsed)

# Test 4.2: Manage Students (List)
print("\n--- Test 4.2: Manage Students ---")
if admin_token:
    resp, elapsed = api_call("GET", "/students/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.2a", "List students", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = data.get('count', len(data)) if isinstance(data, dict) else len(data)
            log_result("4.2a", "List students", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("4.2a", "List students", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test 4.3: Manage Faculty (List)
print("\n--- Test 4.3: Manage Faculty ---")
if admin_token:
    resp, elapsed = api_call("GET", "/faculty/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.3", "List faculty", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = data.get('count', len(data)) if isinstance(data, dict) else len(data)
            log_result("4.3", "List faculty", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("4.3", "List faculty", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test 4.4: Manage Departments
print("\n--- Test 4.4: Manage Departments ---")
if admin_token:
    resp, elapsed = api_call("GET", "/departments/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.4", "List departments", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = data.get('count', len(data)) if isinstance(data, dict) else len(data)
            log_result("4.4", "List departments", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("4.4", "List departments", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test 4.5: Manage Courses
print("\n--- Test 4.5: Manage Courses ---")
if admin_token:
    resp, elapsed = api_call("GET", "/courses/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.5", "List courses", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = data.get('count', len(data)) if isinstance(data, dict) else len(data)
            log_result("4.5", "List courses", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("4.5", "List courses", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test 4.6: Course Allocations
print("\n--- Test 4.6: Course Allocations ---")
if admin_token:
    resp, elapsed = api_call("GET", "/course-allocations/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.6", "List course allocations", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = data.get('count', len(data)) if isinstance(data, dict) else len(data)
            log_result("4.6", "List course allocations", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("4.6", "List course allocations", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test 4.7: Manage Rooms
print("\n--- Test 4.7: Manage Rooms ---")
if admin_token:
    resp, elapsed = api_call("GET", "/rooms/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.7", "List rooms", "FAIL", f"Error: {resp}", elapsed)
    else:
        if resp.status_code == 200:
            data = resp.json()
            count = data.get('count', len(data)) if isinstance(data, dict) else len(data)
            log_result("4.7", "List rooms", "PASS", f"Count: {count}", elapsed)
        else:
            log_result("4.7", "List rooms", "FAIL",
                       f"Status: {resp.status_code}", elapsed)

# Test 4.8: Timetable endpoints  
print("\n--- Test 4.8: Timetable Endpoints ---")
if admin_token:
    resp, elapsed = api_call("GET", "/timetable/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.8", "Timetable list", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("4.8", "Timetable list",
                   "PASS" if resp.status_code == 200 else "WARN",
                   f"Status: {resp.status_code}", elapsed)

# Test 4.9: Exams
print("\n--- Test 4.9: Exams ---")
if admin_token:
    resp, elapsed = api_call("GET", "/exams/", token=admin_token)
    if isinstance(resp, str):
        log_result("4.9", "Exams list", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("4.9", "Exams list",
                   "PASS" if resp.status_code == 200 else "WARN",
                   f"Status: {resp.status_code}", elapsed)

# Test 4.10: Analytics
print("\n--- Test 4.10: Analytics ---")
if admin_token:
    for endpoint, name in [
        ("/analytics/attendance/", "Attendance analytics"),
        ("/analytics/courses/", "Course analytics"),
        ("/analytics/departments/", "Department analytics"),
    ]:
        resp, elapsed = api_call("GET", endpoint, token=admin_token)
        if isinstance(resp, str):
            log_result("4.10", name, "FAIL", f"Error: {resp}", elapsed)
        else:
            log_result("4.10", name,
                       "PASS" if resp.status_code == 200 else "WARN",
                       f"Status: {resp.status_code}", elapsed)


# ============================================
# SECTION 5: CROSS-CUTTING / SECURITY
# ============================================
print("\n" + "="*70)
print("SECTION 5: SECURITY & CROSS-CUTTING TESTS")
print("="*70)

# Test 5.1: Role-based access
print("\n--- Test 5.1: Role-Based Access Control ---")
# Student trying admin endpoints
if student_token:
    resp, elapsed = api_call("GET", "/dashboard/admin/", token=student_token)
    if isinstance(resp, str):
        log_result("5.1a", "Student cannot access admin dashboard", "FAIL", f"Error: {resp}", elapsed)
    else:
        log_result("5.1a", "Student cannot access admin dashboard",
                   "PASS" if resp.status_code in [403, 401] else "FAIL",
                   f"Status: {resp.status_code} (expected 403)", elapsed)

# Unauthenticated access to student dashboard
resp, elapsed = api_call("GET", f"/dashboard/student/some-id/")
if isinstance(resp, str):
    log_result("5.1b", "Unauth cannot access student dashboard", "FAIL", f"Error: {resp}", elapsed)
else:
    log_result("5.1b", "Unauth cannot access student dashboard",
               "PASS" if resp.status_code == 401 else "FAIL",
               f"Status: {resp.status_code}", elapsed)

# Test 5.2: API response times
print("\n--- Test 5.2: API Response Times ---")
if admin_token:
    endpoints_to_time = [
        ("/students/", "Students list"),
        ("/faculty/", "Faculty list"),
        ("/courses/", "Courses list"),
        ("/departments/", "Departments list"),
        ("/rooms/", "Rooms list"),
    ]
    total_time = 0
    for ep, name in endpoints_to_time:
        resp, elapsed = api_call("GET", ep, token=admin_token)
        total_time += elapsed
        threshold = 500
        if isinstance(resp, str):
            log_result("5.2", f"{name} response time", "FAIL", f"Error: {resp}", elapsed)
        else:
            status = "PASS" if elapsed < threshold else "WARN"
            log_result("5.2", f"{name} response time", status,
                       f"{elapsed}ms (threshold: {threshold}ms)", elapsed)
    avg_time = total_time // len(endpoints_to_time)
    print(f"\n  Average API response time: {avg_time}ms")


# ============================================  
# SECTION 6: DATABASE INTEGRITY
# ============================================
print("\n" + "="*70)
print("SECTION 6: DATABASE INTEGRITY CHECKS")
print("="*70)

from apps.departments.models import Department
from apps.courses.models import Course, CourseAllocation, Enrollment

# Check counts
total_students = Student.objects.count()
total_faculty = Faculty.objects.count()
total_courses = Course.objects.count()
total_depts = Department.objects.count()
total_rooms = 0
try:
    from apps.timetable.models import Room
    total_rooms = Room.objects.count()
except:
    pass
total_allocations = CourseAllocation.objects.count()
total_enrollments = Enrollment.objects.count()

print(f"\n  Database Summary:")
print(f"    Students: {total_students}")
print(f"    Faculty: {total_faculty}")
print(f"    Courses: {total_courses}")
print(f"    Departments: {total_depts}")
print(f"    Rooms: {total_rooms}")
print(f"    Allocations: {total_allocations}")
print(f"    Enrollments: {total_enrollments}")

log_result("6.1", "Students exist in database",
           "PASS" if total_students > 0 else "FAIL",
           f"Count: {total_students}")
log_result("6.2", "Faculty exist in database",
           "PASS" if total_faculty > 0 else "FAIL",
           f"Count: {total_faculty}")
log_result("6.3", "Courses created",
           "PASS" if total_courses > 0 else "FAIL",
           f"Count: {total_courses}")
log_result("6.4", "Departments exist",
           "PASS" if total_depts > 0 else "FAIL",
           f"Count: {total_depts}")
log_result("6.5", "Rooms exist",
           "PASS" if total_rooms > 0 else "FAIL",
           f"Count: {total_rooms}")
log_result("6.6", "Course allocations exist",
           "PASS" if total_allocations > 0 else "FAIL",
           f"Count: {total_allocations}")
log_result("6.7", "Enrollments exist",
           "PASS" if total_enrollments > 0 else "FAIL",
           f"Count: {total_enrollments}")

# Check FK integrity
students_without_dept = Student.objects.filter(department__isnull=True).count()
log_result("6.8", "All students have departments",
           "PASS" if students_without_dept == 0 else "WARN",
           f"Orphaned: {students_without_dept}")

faculty_without_dept = Faculty.objects.filter(department__isnull=True).count()
log_result("6.9", "All faculty have departments",
           "PASS" if faculty_without_dept == 0 else "WARN",
           f"Orphaned: {faculty_without_dept}")

courses_without_dept = Course.objects.filter(department__isnull=True).count()
log_result("6.10", "All courses have departments",
           "PASS" if courses_without_dept == 0 else "WARN",
           f"Orphaned: {courses_without_dept}")


# ============================================
# SECTION 7: FRONTEND CODE ANALYSIS
# ============================================
print("\n" + "="*70)
print("SECTION 7: FRONTEND STATIC ANALYSIS")
print("="*70)

# Check if build exists
import os
build_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 
                           "university-frontend", "build")
log_result("7.1", "Production build exists",
           "PASS" if os.path.exists(build_path) else "WARN",
           f"Path: {build_path}")

# Check package.json
pkg_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 
                         "university-frontend", "package.json")
if os.path.exists(pkg_path):
    with open(pkg_path, 'r') as f:
        pkg = json.load(f)
    deps = pkg.get('dependencies', {})
    log_result("7.2", "React dependency present",
               "PASS" if 'react' in deps else "FAIL",
               f"Version: {deps.get('react', 'missing')}")
    log_result("7.3", "React Router present",
               "PASS" if 'react-router-dom' in deps else "FAIL",
               f"Version: {deps.get('react-router-dom', 'missing')}")
    log_result("7.4", "Axios present",
               "PASS" if 'axios' in deps else "FAIL",
               f"Version: {deps.get('axios', 'missing')}")
    log_result("7.5", "Toast notification lib present",
               "PASS" if 'react-toastify' in deps else "FAIL",
               f"Version: {deps.get('react-toastify', 'missing')}")
    log_result("7.6", "Charting library present",
               "PASS" if 'recharts' in deps else "WARN",
               f"recharts: {deps.get('recharts', 'missing')}")


# ============================================
# FINAL REPORT
# ============================================
print("\n\n" + "="*70)
print("           FINAL TEST REPORT SUMMARY")
print("="*70)
print(f"\n  Test Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"  Total Tests: {len(RESULTS)}")
print(f"  ✅ Passed: {PASS_COUNT}")
print(f"  ❌ Failed: {FAIL_COUNT}")
print(f"  ⚠️  Warnings: {WARN_COUNT}")
overall = "PASS" if FAIL_COUNT == 0 else ("PARTIAL" if PASS_COUNT > FAIL_COUNT else "FAIL")
print(f"  Overall: {overall}")

# Print failures
if FAIL_COUNT > 0:
    print(f"\n  FAILURES:")
    for r in RESULTS:
        if r['status'] == 'FAIL':
            print(f"    ❌ [{r['test_id']}] {r['name']}: {r['details'][:100]}")

if WARN_COUNT > 0:
    print(f"\n  WARNINGS:")
    for r in RESULTS:
        if r['status'] == 'WARN':
            print(f"    ⚠️  [{r['test_id']}] {r['name']}: {r['details'][:100]}")

print("\n" + "="*70)
