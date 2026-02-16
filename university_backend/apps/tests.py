"""
Tests for the University Management System.
Comprehensive test suite covering models, serializers, views, and business logic.
"""
import uuid
from datetime import date, time, timedelta
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APITestCase, APIClient
from rest_framework import status

from apps.users.models import User, Student, Faculty, AdminProfile
from apps.departments.models import Department
from apps.courses.models import Course, CourseAllocation, Enrollment
from apps.timetable.models import Room, Timetable
from apps.attendance.models import Attendance
from apps.exams.models import Exam, ExamSupervision
from apps.notifications.models import Notification


# ============================================
# Helper Mixins
# ============================================

class TestDataMixin:
    """Mixin to create common test data."""

    def create_department(self, **kwargs):
        defaults = {
            'department_code': 'CSE',
            'department_name': 'Computer Science & Engineering',
            'building': 'Block A',
            'established_year': 2000,
        }
        defaults.update(kwargs)
        return Department.objects.create(**defaults)

    def create_admin_user(self, email='admin@test.com', password='testpass123'):
        user = User.objects.create_user(
            email=email, password=password,
            first_name='Admin', last_name='User',
            user_type='admin', is_staff=True
        )
        dept = self.create_department()
        admin = AdminProfile.objects.create(
            user=user, admin_id='ADM2024001',
            phone_number='1234567890', role='Super Admin',
            department=dept
        )
        return user, admin

    def create_faculty_user(self, email='faculty@test.com', password='testpass123', dept=None):
        user = User.objects.create_user(
            email=email, password=password,
            first_name='Faculty', last_name='User',
            user_type='faculty'
        )
        if not dept:
            dept = Department.objects.first() or self.create_department()
        faculty = Faculty.objects.create(
            user=user, faculty_id='FAC2024001',
            phone_number='1234567890',
            date_of_birth=date(1980, 1, 1),
            gender='Male', department=dept,
            specialization='Data Science',
            qualification='PhD',
            experience_years=10,
            joining_date=date(2020, 1, 1)
        )
        return user, faculty

    def create_student_user(self, email='student@test.com', password='testpass123', dept=None):
        user = User.objects.create_user(
            email=email, password=password,
            first_name='Student', last_name='User',
            user_type='student'
        )
        if not dept:
            dept = Department.objects.first() or self.create_department()
        student = Student.objects.create(
            user=user, student_id='STU2024001',
            phone_number='1234567890',
            date_of_birth=date(2002, 1, 1),
            gender='Male', department=dept,
            year=3, section='A',
            enrollment_date=date(2021, 8, 1)
        )
        return user, student

    def create_course(self, dept=None, **kwargs):
        if not dept:
            dept = Department.objects.first() or self.create_department()
        defaults = {
            'course_code': 'CSE301',
            'course_name': 'Data Structures',
            'course_type': 'Theory',
            'credits': 4,
            'semester': 3,
            'department': dept,
            'max_capacity': 60,
        }
        defaults.update(kwargs)
        return Course.objects.create(**defaults)

    def create_room(self, **kwargs):
        defaults = {
            'room_number': 'R-301',
            'room_name': 'Room 301',
            'building': 'Block A',
            'room_type': 'Classroom',
            'capacity': 60,
            'floor': 3,
        }
        defaults.update(kwargs)
        return Room.objects.create(**defaults)


# ============================================
# Model Tests
# ============================================

class UserModelTest(TestCase, TestDataMixin):
    """Test User model."""

    def test_create_user(self):
        user = User.objects.create_user(
            email='test@test.com', password='testpass123',
            first_name='Test', last_name='User', user_type='student'
        )
        self.assertEqual(user.email, 'test@test.com')
        self.assertTrue(user.check_password('testpass123'))
        self.assertEqual(user.full_name, 'Test User')
        self.assertTrue(user.is_student)

    def test_create_superuser(self):
        user = User.objects.create_superuser(
            email='super@test.com', password='testpass123',
            first_name='Super', last_name='Admin'
        )
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertEqual(user.user_type, 'admin')

    def test_user_email_required(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(email='', password='testpass123')


class StudentModelTest(TestCase, TestDataMixin):
    """Test Student model."""

    def test_create_student(self):
        _, student = self.create_student_user()
        self.assertEqual(student.student_id, 'STU2024001')
        self.assertEqual(student.year, 3)
        self.assertEqual(student.section, 'A')

    def test_student_str(self):
        _, student = self.create_student_user()
        self.assertIn('STU2024001', str(student))


class DepartmentModelTest(TestCase, TestDataMixin):
    """Test Department model."""

    def test_create_department(self):
        dept = self.create_department()
        self.assertEqual(dept.department_code, 'CSE')
        self.assertTrue(dept.is_active)

    def test_update_counts(self):
        dept = self.create_department()
        self.create_student_user(dept=dept)
        dept.update_counts()
        self.assertEqual(dept.total_students, 1)


class CourseModelTest(TestCase, TestDataMixin):
    """Test Course model."""

    def test_create_course(self):
        course = self.create_course()
        self.assertEqual(course.course_code, 'CSE301')
        self.assertEqual(course.credits, 4)

    def test_course_str(self):
        course = self.create_course()
        self.assertIn('CSE301', str(course))


class RoomModelTest(TestCase, TestDataMixin):
    """Test Room model."""

    def test_create_room(self):
        room = self.create_room()
        self.assertEqual(room.room_number, 'R-301')
        self.assertEqual(room.capacity, 60)


# ============================================
# Authentication API Tests
# ============================================

@override_settings(
    DATABASES={'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': ':memory:'}},
)
class AuthenticationAPITest(APITestCase, TestDataMixin):
    """Test authentication endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.dept = self.create_department()

    def test_student_registration(self):
        data = {
            'email': 'newstudent@test.com',
            'password': 'securepass123',
            'first_name': 'New',
            'last_name': 'Student',
            'student_id': 'STU2024002',
            'phone_number': '1234567890',
            'date_of_birth': '2002-01-01',
            'gender': 'Male',
            'department_id': str(self.dept.id),
            'year': 1,
            'section': 'A',
            'enrollment_date': '2024-08-01',
        }
        response = self.client.post('/api/auth/register/student/', data, format='json')
        self.assertIn(response.status_code, [201, 200])

    def test_login(self):
        user, _ = self.create_student_user()
        response = self.client.post('/api/auth/login/', {
            'email': 'student@test.com',
            'password': 'testpass123',
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('tokens', response.data)

    def test_login_invalid_credentials(self):
        response = self.client.post('/api/auth/login/', {
            'email': 'nonexistent@test.com',
            'password': 'wrongpass',
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_me_endpoint(self):
        user, _ = self.create_student_user()
        self.client.force_authenticate(user=user)
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['user']['email'], 'student@test.com')

    def test_change_password(self):
        user, _ = self.create_student_user()
        self.client.force_authenticate(user=user)
        response = self.client.post('/api/auth/change-password/', {
            'old_password': 'testpass123',
            'new_password': 'newpass12345',
            'confirm_password': 'newpass12345',
        }, format='json')
        self.assertEqual(response.status_code, 200)


# ============================================
# CRUD API Tests
# ============================================

class StudentAPITest(APITestCase, TestDataMixin):
    """Test student endpoints."""

    def setUp(self):
        self.admin_user, self.admin = self.create_admin_user()
        self.client.force_authenticate(user=self.admin_user)

    def test_list_students(self):
        self.create_student_user()
        response = self.client.get('/api/students/')
        self.assertEqual(response.status_code, 200)

    def test_get_student(self):
        _, student = self.create_student_user()
        response = self.client.get(f'/api/students/{student.id}/')
        self.assertEqual(response.status_code, 200)

    def test_student_timetable(self):
        _, student = self.create_student_user()
        response = self.client.get(f'/api/students/{student.id}/timetable/')
        self.assertEqual(response.status_code, 200)

    def test_student_attendance_summary(self):
        _, student = self.create_student_user()
        response = self.client.get(f'/api/students/{student.id}/attendance/summary/')
        self.assertEqual(response.status_code, 200)


class DepartmentAPITest(APITestCase, TestDataMixin):
    """Test department endpoints."""

    def setUp(self):
        self.admin_user, _ = self.create_admin_user()
        self.client.force_authenticate(user=self.admin_user)

    def test_list_departments(self):
        response = self.client.get('/api/departments/')
        self.assertEqual(response.status_code, 200)

    def test_create_department(self):
        response = self.client.post('/api/departments/', {
            'department_code': 'ECE',
            'department_name': 'Electronics',
            'building': 'Block B',
            'established_year': 2005,
        }, format='json')
        self.assertEqual(response.status_code, 201)

    def test_department_students(self):
        dept = Department.objects.first()
        response = self.client.get(f'/api/departments/{dept.id}/students/')
        self.assertEqual(response.status_code, 200)


class CourseAPITest(APITestCase, TestDataMixin):
    """Test course endpoints."""

    def setUp(self):
        self.admin_user, _ = self.create_admin_user()
        self.client.force_authenticate(user=self.admin_user)
        self.dept = Department.objects.first()

    def test_list_courses(self):
        self.create_course(dept=self.dept)
        response = self.client.get('/api/courses/')
        self.assertEqual(response.status_code, 200)

    def test_create_course(self):
        response = self.client.post('/api/courses/', {
            'course_code': 'CSE302',
            'course_name': 'DBMS',
            'course_type': 'Theory',
            'credits': 3,
            'semester': 3,
            'department': str(self.dept.id),
            'max_capacity': 60,
        }, format='json')
        self.assertEqual(response.status_code, 201)

    def test_filter_courses_by_department(self):
        self.create_course(dept=self.dept)
        response = self.client.get('/api/courses/', {'department': 'CSE'})
        self.assertEqual(response.status_code, 200)


class RoomAPITest(APITestCase, TestDataMixin):
    """Test room endpoints."""

    def setUp(self):
        self.admin_user, _ = self.create_admin_user()
        self.client.force_authenticate(user=self.admin_user)

    def test_list_rooms(self):
        self.create_room()
        response = self.client.get('/api/rooms/')
        self.assertEqual(response.status_code, 200)

    def test_create_room(self):
        response = self.client.post('/api/rooms/', {
            'room_number': 'R-302',
            'room_name': 'Room 302',
            'building': 'Block A',
            'room_type': 'Classroom',
            'capacity': 50,
            'floor': 3,
        }, format='json')
        self.assertEqual(response.status_code, 201)

    def test_available_rooms(self):
        self.create_room()
        response = self.client.get('/api/rooms/available/', {
            'day': 'Monday',
            'start_time': '09:00',
            'end_time': '10:00',
        })
        self.assertEqual(response.status_code, 200)


# ============================================
# Business Logic Tests
# ============================================

class AttendanceBusinessLogicTest(APITestCase, TestDataMixin):
    """Test attendance business logic."""

    def setUp(self):
        self.dept = self.create_department()
        self.faculty_user, self.faculty = self.create_faculty_user(dept=self.dept)
        self.student_user, self.student = self.create_student_user(
            email='stud2@test.com', dept=self.dept
        )
        self.course = self.create_course(dept=self.dept)
        self.allocation = CourseAllocation.objects.create(
            course=self.course, faculty=self.faculty,
            academic_year='2024-2025', semester='Fall',
            year=3, section='A'
        )
        Enrollment.objects.create(
            student=self.student, course=self.course,
            course_allocation=self.allocation,
            academic_year='2024-2025', semester='Fall',
        )
        self.client.force_authenticate(user=self.faculty_user)

    def test_mark_attendance(self):
        response = self.client.post(
            f'/api/faculty/{self.faculty.id}/mark-attendance/',
            {
                'course_allocation_id': str(self.allocation.id),
                'date': str(date.today()),
                'attendance_records': [
                    {'student_id': str(self.student.id), 'status': 'Present'},
                ]
            },
            format='json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['marked_count'], 1)


class TimetableAlgorithmTest(TestCase, TestDataMixin):
    """Test timetable generation algorithm."""

    def setUp(self):
        self.dept = self.create_department()
        _, self.faculty = self.create_faculty_user(dept=self.dept)
        _, self.student = self.create_student_user(
            email='stud3@test.com', dept=self.dept
        )
        self.room = self.create_room()
        self.course = self.create_course(dept=self.dept)
        self.allocation = CourseAllocation.objects.create(
            course=self.course, faculty=self.faculty,
            academic_year='2024-2025', semester='Fall',
            year=3, section='A'
        )
        Enrollment.objects.create(
            student=self.student, course=self.course,
            course_allocation=self.allocation,
            academic_year='2024-2025', semester='Fall',
        )

    def test_generate_timetable(self):
        from apps.timetable.algorithms import generate_timetable
        result = generate_timetable('2024-2025', 'Fall')
        self.assertTrue(result['total_slots_created'] > 0)
        self.assertIn(self.course.course_code, [
            t.course_allocation.course.course_code
            for t in Timetable.objects.all()
        ])

    def test_no_allocations(self):
        from apps.timetable.algorithms import generate_timetable
        result = generate_timetable('2025-2026', 'Spring')
        self.assertFalse(result['success'])

    def test_check_conflicts(self):
        from apps.timetable.algorithms import check_conflicts
        # Add a slot first
        Timetable.objects.create(
            course_allocation=self.allocation,
            room=self.room,
            day_of_week='Monday',
            start_time=time(9, 0),
            end_time=time(10, 0),
            academic_year='2024-2025',
            semester='Fall',
        )
        conflicts = check_conflicts(
            str(self.allocation.id), str(self.room.id),
            'Monday', time(9, 0), time(10, 0),
            '2024-2025', 'Fall'
        )
        self.assertTrue(len(conflicts) > 0)


# ============================================
# Permission Tests
# ============================================

class PermissionTest(APITestCase, TestDataMixin):
    """Test permission enforcement."""

    def test_unauthenticated_access_denied(self):
        response = self.client.get('/api/students/')
        self.assertEqual(response.status_code, 401)

    def test_student_cannot_create_department(self):
        user, _ = self.create_student_user()
        self.client.force_authenticate(user=user)
        response = self.client.post('/api/departments/', {
            'department_code': 'TEST',
            'department_name': 'Test',
            'building': 'X',
            'established_year': 2020,
        }, format='json')
        self.assertEqual(response.status_code, 403)

    def test_admin_can_create_department(self):
        user, _ = self.create_admin_user()
        self.client.force_authenticate(user=user)
        response = self.client.post('/api/departments/', {
            'department_code': 'ECE2',
            'department_name': 'Electronics 2',
            'building': 'Block C',
            'established_year': 2010,
        }, format='json')
        self.assertEqual(response.status_code, 201)
