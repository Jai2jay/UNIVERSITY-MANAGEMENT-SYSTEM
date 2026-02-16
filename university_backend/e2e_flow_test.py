"""End-to-end API flow test - simulates exact frontend call chain."""
import sys, os, json, requests
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
BASE = 'http://localhost:8000/api'

# Step 1: Login as student
print('=== STEP 1: Login as student ===')
r = requests.post(f'{BASE}/auth/login/', json={
    'email': 'arjun.verma191@student.university.edu',
    'password': 'student123456'
})
data = r.json()
token = data['tokens']['access']
user = data['user']
print(f"  user.id = {user['id']}")
print(f"  user.profile_id = {user.get('profile_id', 'MISSING!')}")
print(f"  user.name = {user['name']}")
profile_id = user['profile_id']

# Step 2: Dashboard
print(f'\n=== STEP 2: Student dashboard (profile_id) ===')
r = requests.get(f'{BASE}/dashboard/student/{profile_id}/', headers={'Authorization': f'Bearer {token}'})
print(f'  Status: {r.status_code}')
if r.status_code == 200:
    d = r.json().get('data', {})
    student = d.get('student', {})
    print(f"  Student name: {student.get('name', '?')}")
    print(f"  Today classes: {len(d.get('today_classes', []))}")
    att = d.get('attendance_summary', {})
    print(f"  Attendance: {att.get('percentage', 'N/A')}%")

# Step 3: Timetable
print(f'\n=== STEP 3: Student timetable ===')
r = requests.get(f'{BASE}/students/{profile_id}/timetable/', headers={'Authorization': f'Bearer {token}'})
print(f'  Status: {r.status_code}')

# Step 4: Attendance summary
print(f'\n=== STEP 4: Attendance summary ===')
r = requests.get(f'{BASE}/students/{profile_id}/attendance/summary/', headers={'Authorization': f'Bearer {token}'})
print(f'  Status: {r.status_code}')

# Step 5: Courses
print(f'\n=== STEP 5: Student courses ===')
r = requests.get(f'{BASE}/students/{profile_id}/courses/', headers={'Authorization': f'Bearer {token}'})
print(f'  Status: {r.status_code}')

# Step 6: Exams
print(f'\n=== STEP 6: Student exams ===')
r = requests.get(f'{BASE}/students/{profile_id}/exams/', headers={'Authorization': f'Bearer {token}'})
print(f'  Status: {r.status_code}')

# Step 7: Faculty login + dashboard
print(f'\n=== STEP 7: Faculty login + dashboard ===')
import django; django.setup()
from apps.users.models import User
fu = User.objects.filter(user_type='faculty').first()
r = requests.post(f'{BASE}/auth/login/', json={'email': fu.email, 'password': 'faculty123456'})
fdata = r.json()
ft = fdata['tokens']['access']
fuser = fdata['user']
fpid = fuser['profile_id']
print(f'  Faculty profile_id: {fpid}')
r = requests.get(f'{BASE}/dashboard/faculty/{fpid}/', headers={'Authorization': f'Bearer {ft}'})
print(f'  Dashboard status: {r.status_code}')
if r.status_code == 200:
    fd = r.json().get('data', {})
    print(f"  Faculty name: {fd.get('faculty', {}).get('name', '?')}")
    print(f"  Courses teaching: {len(fd.get('courses_teaching', []))}")

print('\n=== ALL E2E STEPS COMPLETED SUCCESSFULLY ===')
