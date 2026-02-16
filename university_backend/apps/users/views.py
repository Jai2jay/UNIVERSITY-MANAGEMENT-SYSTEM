"""
User views (Student, Faculty, Admin CRUD + nested endpoints).
"""
import csv
import io
import re
from datetime import date, datetime

from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import models, transaction
from django.http import HttpResponse
from django.utils import timezone

from .models import Student, Faculty, AdminProfile, User
from .serializers import (
    StudentListSerializer, StudentDetailSerializer, StudentCreateSerializer,
    FacultyListSerializer, FacultyDetailSerializer, FacultyCreateSerializer,
    AdminListSerializer, AdminDetailSerializer, AdminCreateSerializer
)
from apps.authentication.permissions import IsAdmin, IsAdminOrFaculty, IsStudentOwner, IsOwnerOrAdmin
from apps.departments.models import Department
from apps.courses.models import Enrollment, CourseAllocation
from apps.courses.serializers import EnrollmentSerializer, CourseAllocationSerializer
from apps.timetable.models import Timetable
from apps.timetable.serializers import TimetableSerializer
from apps.attendance.models import Attendance
from apps.attendance.serializers import AttendanceSerializer
from apps.exams.models import Exam
from apps.exams.serializers import ExamListSerializer
from apps.notifications.models import Notification
from apps.notifications.serializers import NotificationSerializer


class StudentViewSet(viewsets.ModelViewSet):
    """Student CRUD + nested endpoints."""
    queryset = Student.objects.filter(is_active=True).select_related('user', 'department')
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['student_id', 'user__first_name', 'user__last_name', 'user__email']
    ordering_fields = ['student_id', 'year', 'created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return StudentListSerializer
        if self.action == 'create':
            return StudentCreateSerializer
        return StudentDetailSerializer

    def get_permissions(self):
        if self.action in ('create', 'destroy'):
            return [IsAuthenticated(), IsAdmin()]
        if self.action in ('update', 'partial_update'):
            return [IsAuthenticated(), IsOwnerOrAdmin()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['get'])
    def timetable(self, request, pk=None):
        """Get student's timetable."""
        student = self.get_object()
        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        )
        allocation_ids = enrollments.values_list('course_allocation_id', flat=True)
        timetable = Timetable.objects.filter(
            course_allocation_id__in=allocation_ids, is_active=True
        ).select_related('course_allocation__course', 'course_allocation__faculty__user', 'room')
        serializer = TimetableSerializer(timetable, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def attendance(self, request, pk=None):
        """Get student's attendance records."""
        student = self.get_object()
        records = Attendance.objects.filter(student=student).select_related(
            'course_allocation__course', 'marked_by__user'
        )
        course_allocation_id = request.query_params.get('course_allocation_id')
        if course_allocation_id:
            records = records.filter(course_allocation_id=course_allocation_id)
        serializer = AttendanceSerializer(records, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'], url_path='attendance/summary')
    def attendance_summary(self, request, pk=None):
        """Get student's attendance summary."""
        student = self.get_object()
        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        ).select_related('course_allocation__course')

        courses_summary = []
        total_attended = 0
        total_classes = 0

        for enrollment in enrollments:
            allocation = enrollment.course_allocation
            records = Attendance.objects.filter(
                student=student, course_allocation=allocation
            )
            total = records.count()
            attended = records.filter(status__in=['Present', 'Late']).count()
            pct = (attended / total * 100) if total > 0 else 0

            total_classes += total
            total_attended += attended

            courses_summary.append({
                'course_code': allocation.course.course_code,
                'course_name': allocation.course.course_name,
                'total_classes': total,
                'attended': attended,
                'percentage': round(pct, 1),
                'status': 'Good' if pct >= 75 else 'Warning',
            })

        overall = (total_attended / total_classes * 100) if total_classes > 0 else 0

        return Response({
            'success': True,
            'data': {
                'student': {
                    'student_id': student.student_id,
                    'name': student.user.full_name,
                },
                'courses': courses_summary,
                'overall_percentage': round(overall, 1),
            }
        })

    @action(detail=True, methods=['get'])
    def courses(self, request, pk=None):
        """Get student's enrolled courses."""
        student = self.get_object()
        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        ).select_related('course', 'course_allocation__faculty__user')
        serializer = EnrollmentSerializer(enrollments, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['post'])
    def enroll(self, request, pk=None):
        """Enroll student in a course."""
        student = self.get_object()
        data = request.data.copy()
        data['student'] = student.id
        serializer = EnrollmentSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {'success': True, 'message': 'Enrolled successfully.', 'data': serializer.data},
            status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=['get'])
    def exams(self, request, pk=None):
        """Get student's upcoming exams."""
        student = self.get_object()
        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        )
        course_ids = enrollments.values_list('course_id', flat=True)
        exams = Exam.objects.filter(
            course_id__in=course_ids, is_active=True,
            exam_date__gte=date.today()
        ).select_related('course', 'room')
        serializer = ExamListSerializer(exams, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def notifications(self, request, pk=None):
        """Get student's notifications."""
        student = self.get_object()
        notifications = Notification.objects.filter(
            recipient_type__in=['Student', 'All']
        ).filter(
            models.Q(recipient_id=student.id) | models.Q(recipient_id__isnull=True)
        )[:20]
        serializer = NotificationSerializer(notifications, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated, IsAdmin], url_path='bulk-upload')
    def bulk_upload(self, request):
        """
        Bulk upload students from CSV file.
        Validates every row, collects errors/warnings, and imports only valid rows
        inside a database transaction. Returns detailed summary with row-level errors.
        """
        # --- File presence & type checks ---
        if 'file' not in request.FILES:
            return Response(
                {'success': False, 'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )

        file = request.FILES['file']
        if not file.name.endswith('.csv'):
            return Response(
                {'success': False, 'error': 'File must be a CSV'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            decoded = file.read().decode('utf-8')
            reader = csv.DictReader(io.StringIO(decoded))
            rows = list(reader)
        except Exception:
            return Response(
                {'success': False, 'error': 'Failed to read CSV'},
                status=status.HTTP_400_BAD_REQUEST
            )

        errors = []
        warnings = []
        valid_rows = []

        # Pre-fetch existing emails & student_ids for uniqueness checks
        existing_emails = set(User.objects.values_list('email', flat=True))
        existing_student_ids = set(Student.objects.values_list('student_id', flat=True))
        dept_cache = {d.department_code: d for d in Department.objects.all()}

        # Track duplicates within the CSV itself
        csv_emails = set()
        csv_student_ids = set()

        email_re = re.compile(r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$')
        student_id_re = re.compile(r'^STU\d{4}\d{3,}$')
        phone_re = re.compile(r'^\d{10,15}$')

        for idx, row in enumerate(rows, start=2):  # Row 2 = first data row after header
            row_errors = []
            row_warnings = []

            # --- Required field checks ---
            required_fields = [
                'student_id', 'first_name', 'last_name', 'email', 'password',
                'date_of_birth', 'gender', 'department_code', 'year', 'section', 'enrollment_date'
            ]
            has_missing = False
            for field in required_fields:
                val = (row.get(field) or '').strip()
                if not val:
                    row_errors.append({'row': idx, 'field': field, 'message': f"Required field '{field}' is missing or empty"})
                    has_missing = True
            if has_missing:
                errors.extend(row_errors)
                continue  # skip further validation if required fields missing

            # Trim all values
            student_id = row['student_id'].strip()
            first_name = row['first_name'].strip()
            last_name = row['last_name'].strip()
            email = row['email'].strip()
            password = row['password'].strip()
            phone_number = (row.get('phone_number') or '').strip()
            dob_str = row['date_of_birth'].strip()
            gender = row['gender'].strip()
            dept_code = row['department_code'].strip()
            year_str = row['year'].strip()
            section = row['section'].strip()
            enroll_str = row['enrollment_date'].strip()

            # --- Format validations ---
            # student_id format
            if not student_id_re.match(student_id):
                row_errors.append({'row': idx, 'field': 'student_id', 'message': f"Student ID '{student_id}' must match format STU{{YEAR}}{{NUMBER}} (e.g. STU2024001)"})

            # student_id uniqueness
            if student_id in existing_student_ids or student_id in csv_student_ids:
                row_errors.append({'row': idx, 'field': 'student_id', 'message': f"Student ID '{student_id}' already exists"})

            # first_name / last_name length
            if len(first_name) > 100:
                row_errors.append({'row': idx, 'field': 'first_name', 'message': 'First name must be at most 100 characters'})
            if len(last_name) > 100:
                row_errors.append({'row': idx, 'field': 'last_name', 'message': 'Last name must be at most 100 characters'})

            # email format & uniqueness
            if not email_re.match(email):
                row_errors.append({'row': idx, 'field': 'email', 'message': f"Email '{email}' is not a valid email address"})
            if email in existing_emails or email in csv_emails:
                row_errors.append({'row': idx, 'field': 'email', 'message': f"Email '{email}' already exists"})

            # password length
            if len(password) < 8:
                row_errors.append({'row': idx, 'field': 'password', 'message': 'Password must be at least 8 characters'})

            # phone validation (optional field)
            if phone_number and not phone_re.match(phone_number):
                row_warnings.append({'row': idx, 'field': 'phone_number', 'message': 'Phone number should be 10-15 digits'})

            # date_of_birth parsing & age warning
            dob = None
            try:
                dob = datetime.strptime(dob_str, '%Y-%m-%d').date()
                age = (date.today() - dob).days // 365
                if age < 15 or age > 50:
                    row_warnings.append({'row': idx, 'field': 'date_of_birth', 'message': f'Student age ({age}) is outside the typical range of 15-50'})
            except ValueError:
                row_errors.append({'row': idx, 'field': 'date_of_birth', 'message': "Date of birth must be in YYYY-MM-DD format"})

            # gender validation
            if gender not in ('Male', 'Female', 'Other'):
                row_warnings.append({'row': idx, 'field': 'gender', 'message': f"Gender '{gender}' is not one of Male, Female, Other"})

            # department existence
            department = dept_cache.get(dept_code)
            if not department:
                row_errors.append({'row': idx, 'field': 'department_code', 'message': f"Department '{dept_code}' not found"})

            # year validation
            try:
                year_val = int(year_str)
                if year_val < 1 or year_val > 4:
                    row_errors.append({'row': idx, 'field': 'year', 'message': 'Year must be between 1 and 4'})
            except ValueError:
                row_errors.append({'row': idx, 'field': 'year', 'message': 'Year must be an integer'})
                year_val = None

            # section validation
            if not (len(section) == 1 and section.isalpha() and section.isupper()):
                row_errors.append({'row': idx, 'field': 'section', 'message': 'Section must be a single letter A-Z'})

            # enrollment_date parsing
            enrollment_date = None
            try:
                enrollment_date = datetime.strptime(enroll_str, '%Y-%m-%d').date()
            except ValueError:
                row_errors.append({'row': idx, 'field': 'enrollment_date', 'message': "Enrollment date must be in YYYY-MM-DD format"})

            # Collect results
            if row_errors:
                errors.extend(row_errors)
            warnings.extend(row_warnings)

            if not row_errors:
                valid_rows.append({
                    'student_id': student_id, 'first_name': first_name, 'last_name': last_name,
                    'email': email, 'password': password, 'phone_number': phone_number,
                    'date_of_birth': dob, 'gender': gender, 'department': department,
                    'year': year_val, 'section': section, 'enrollment_date': enrollment_date,
                })
                csv_emails.add(email)
                csv_student_ids.add(student_id)

        # --- Import valid rows inside a transaction ---
        imported = 0
        try:
            with transaction.atomic():
                for vr in valid_rows:
                    user = User.objects.create_user(
                        email=vr['email'],
                        password=vr['password'],
                        first_name=vr['first_name'],
                        last_name=vr['last_name'],
                        user_type='student'
                    )
                    Student.objects.create(
                        user=user,
                        student_id=vr['student_id'],
                        phone_number=vr['phone_number'],
                        date_of_birth=vr['date_of_birth'],
                        gender=vr['gender'],
                        department=vr['department'],
                        year=vr['year'],
                        section=vr['section'],
                        enrollment_date=vr['enrollment_date'],
                    )
                    imported += 1
        except Exception as e:
            return Response(
                {'success': False, 'error': f'Database error during import: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response({
            'success': True,
            'summary': {
                'total_rows': len(rows),
                'valid_rows': len(valid_rows),
                'imported': imported,
                'errors': len(errors),
                'warnings': len(warnings),
            },
            'details': {
                'errors': errors,
                'warnings': warnings,
            }
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated, IsAdmin], url_path='download-template')
    def download_template(self, request):
        """Generate and return a CSV template file for student bulk upload."""
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="students_template.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'student_id', 'first_name', 'last_name', 'email', 'password',
            'phone_number', 'date_of_birth', 'gender', 'department_code',
            'year', 'section', 'enrollment_date'
        ])
        # Sample row with realistic example data
        writer.writerow([
            'STU2024001', 'John', 'Doe', 'john.doe@university.edu', 'password123',
            '9876543210', '2004-05-15', 'Male', 'CSE',
            '1', 'A', '2024-08-01'
        ])
        return response

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated, IsAdmin], url_path='promote-batch')
    def promote_batch(self, request):
        """Promote all students in a year to next year."""
        current_year = request.data.get('year')
        department_id = request.data.get('department_id')
        
        if not current_year:
            return Response(
                {'success': False, 'error': {'message': 'Year is required'}},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        students = Student.objects.filter(year=current_year, is_active=True)
        if department_id:
            students = students.filter(department_id=department_id)
        
        if current_year >= 4:
            # Graduate students
            count = students.update(is_active=False)
            return Response({
                'success': True,
                'message': f'Graduated {count} students',
                'count': count
            })
        else:
            # Promote to next year
            count = students.update(year=current_year + 1)
            return Response({
                'success': True,
                'message': f'Promoted {count} students from Year {current_year} to Year {current_year + 1}',
                'count': count
            })


class FacultyViewSet(viewsets.ModelViewSet):
    """Faculty CRUD + nested endpoints."""
    queryset = Faculty.objects.filter(is_active=True).select_related('user', 'department')
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['faculty_id', 'user__first_name', 'user__last_name', 'user__email']
    ordering_fields = ['faculty_id', 'experience_years', 'created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return FacultyListSerializer
        if self.action == 'create':
            return FacultyCreateSerializer
        return FacultyDetailSerializer

    def get_permissions(self):
        if self.action in ('create', 'destroy'):
            return [IsAuthenticated(), IsAdmin()]
        if self.action in ('update', 'partial_update'):
            return [IsAuthenticated(), IsOwnerOrAdmin()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['get'])
    def courses(self, request, pk=None):
        """Get faculty's course allocations."""
        faculty = self.get_object()
        allocations = CourseAllocation.objects.filter(
            faculty=faculty, is_active=True
        ).select_related('course', 'course__department')
        serializer = CourseAllocationSerializer(allocations, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def timetable(self, request, pk=None):
        """Get faculty's timetable."""
        faculty = self.get_object()
        allocations = CourseAllocation.objects.filter(
            faculty=faculty, is_active=True
        )
        timetable = Timetable.objects.filter(
            course_allocation__in=allocations, is_active=True
        ).select_related('course_allocation__course', 'room')
        serializer = TimetableSerializer(timetable, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def students(self, request, pk=None):
        """Get students in faculty's courses."""
        faculty = self.get_object()
        allocations = CourseAllocation.objects.filter(faculty=faculty, is_active=True)
        enrollments = Enrollment.objects.filter(
            course_allocation__in=allocations, status='Enrolled', is_active=True
        ).select_related('student__user', 'course')
        serializer = EnrollmentSerializer(enrollments, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['post'], url_path='mark-attendance')
    def mark_attendance(self, request, pk=None):
        """Mark attendance for a class."""
        from apps.attendance.serializers import MarkAttendanceSerializer
        faculty = self.get_object()
        serializer = MarkAttendanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        allocation = CourseAllocation.objects.get(id=data['course_allocation_id'])

        if allocation.faculty != faculty:
            return Response(
                {'success': False, 'error': {'message': 'Not authorized for this course.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        marked_count = 0
        warnings = []

        for record in data['attendance_records']:
            student = Student.objects.get(id=record['student_id'])
            Attendance.objects.update_or_create(
                student=student,
                course_allocation=allocation,
                date=data['date'],
                defaults={
                    'status': record['status'],
                    'marked_by': faculty,
                    'remarks': record.get('remarks', ''),
                }
            )
            marked_count += 1

            # Check attendance percentage
            total = Attendance.objects.filter(
                student=student, course_allocation=allocation
            ).count()
            attended = Attendance.objects.filter(
                student=student, course_allocation=allocation,
                status__in=['Present', 'Late']
            ).count()
            pct = (attended / total * 100) if total > 0 else 100
            if pct < 75:
                warnings.append({
                    'student_id': str(student.id),
                    'student_name': student.user.full_name,
                    'attendance_percentage': round(pct, 1),
                    'message': 'Below 75% threshold',
                })

        return Response({
            'success': True,
            'message': 'Attendance marked successfully',
            'marked_count': marked_count,
            'date': str(data['date']),
            'course': allocation.course.course_name,
            'warnings': warnings,
        })

    @action(detail=True, methods=['get'])
    def exams(self, request, pk=None):
        """Get faculty's exam supervisions."""
        faculty = self.get_object()
        from apps.exams.models import ExamSupervision
        supervisions = ExamSupervision.objects.filter(faculty=faculty).select_related('exam__course', 'exam__room')
        exams = [s.exam for s in supervisions]
        serializer = ExamListSerializer(exams, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated, IsAdmin], url_path='bulk-upload')
    def bulk_upload(self, request):
        """
        Bulk upload faculty from CSV file.
        Validates every row, collects errors/warnings, and imports only valid rows
        inside a database transaction.
        """
        # --- File presence & type checks ---
        if 'file' not in request.FILES:
            return Response(
                {'success': False, 'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )

        file = request.FILES['file']
        if not file.name.endswith('.csv'):
            return Response(
                {'success': False, 'error': 'File must be a CSV'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            decoded = file.read().decode('utf-8')
            reader = csv.DictReader(io.StringIO(decoded))
            rows = list(reader)
        except Exception:
            return Response(
                {'success': False, 'error': 'Failed to read CSV'},
                status=status.HTTP_400_BAD_REQUEST
            )

        errors = []
        warnings = []
        valid_rows = []

        existing_emails = set(User.objects.values_list('email', flat=True))
        existing_faculty_ids = set(Faculty.objects.values_list('faculty_id', flat=True))
        dept_cache = {d.department_code: d for d in Department.objects.all()}

        csv_emails = set()
        csv_faculty_ids = set()

        email_re = re.compile(r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$')
        faculty_id_re = re.compile(r'^FAC\d{4}\d{3,}$')
        phone_re = re.compile(r'^\d{10,15}$')
        valid_qualifications = ('PhD', 'Masters', 'Bachelors')

        for idx, row in enumerate(rows, start=2):
            row_errors = []
            row_warnings = []

            required_fields = [
                'faculty_id', 'first_name', 'last_name', 'email', 'password',
                'date_of_birth', 'gender', 'department_code', 'specialization',
                'qualification', 'experience_years', 'joining_date'
            ]
            has_missing = False
            for field in required_fields:
                val = (row.get(field) or '').strip()
                if not val:
                    row_errors.append({'row': idx, 'field': field, 'message': f"Required field '{field}' is missing or empty"})
                    has_missing = True
            if has_missing:
                errors.extend(row_errors)
                continue

            faculty_id = row['faculty_id'].strip()
            first_name = row['first_name'].strip()
            last_name = row['last_name'].strip()
            email = row['email'].strip()
            password = row['password'].strip()
            phone_number = (row.get('phone_number') or '').strip()
            dob_str = row['date_of_birth'].strip()
            gender = row['gender'].strip()
            dept_code = row['department_code'].strip()
            specialization = row['specialization'].strip()
            qualification = row['qualification'].strip()
            exp_str = row['experience_years'].strip()
            join_str = row['joining_date'].strip()

            # faculty_id format & uniqueness
            if not faculty_id_re.match(faculty_id):
                row_errors.append({'row': idx, 'field': 'faculty_id', 'message': f"Faculty ID '{faculty_id}' must match format FAC{{YEAR}}{{NUMBER}} (e.g. FAC2024001)"})
            if faculty_id in existing_faculty_ids or faculty_id in csv_faculty_ids:
                row_errors.append({'row': idx, 'field': 'faculty_id', 'message': f"Faculty ID '{faculty_id}' already exists"})

            # name length
            if len(first_name) > 100:
                row_errors.append({'row': idx, 'field': 'first_name', 'message': 'First name must be at most 100 characters'})
            if len(last_name) > 100:
                row_errors.append({'row': idx, 'field': 'last_name', 'message': 'Last name must be at most 100 characters'})

            # email
            if not email_re.match(email):
                row_errors.append({'row': idx, 'field': 'email', 'message': f"Email '{email}' is not a valid email address"})
            if email in existing_emails or email in csv_emails:
                row_errors.append({'row': idx, 'field': 'email', 'message': f"Email '{email}' already exists"})

            # password
            if len(password) < 8:
                row_errors.append({'row': idx, 'field': 'password', 'message': 'Password must be at least 8 characters'})

            # phone (optional)
            if phone_number and not phone_re.match(phone_number):
                row_warnings.append({'row': idx, 'field': 'phone_number', 'message': 'Phone number should be 10-15 digits'})

            # date_of_birth
            dob = None
            try:
                dob = datetime.strptime(dob_str, '%Y-%m-%d').date()
            except ValueError:
                row_errors.append({'row': idx, 'field': 'date_of_birth', 'message': "Date of birth must be in YYYY-MM-DD format"})

            # gender
            if gender not in ('Male', 'Female', 'Other'):
                row_warnings.append({'row': idx, 'field': 'gender', 'message': f"Gender '{gender}' is not one of Male, Female, Other"})

            # department
            department = dept_cache.get(dept_code)
            if not department:
                row_errors.append({'row': idx, 'field': 'department_code', 'message': f"Department '{dept_code}' not found"})

            # qualification
            if qualification not in valid_qualifications:
                row_warnings.append({'row': idx, 'field': 'qualification', 'message': f"Qualification '{qualification}' is not one of {', '.join(valid_qualifications)}"})

            # experience_years
            exp_val = None
            try:
                exp_val = int(exp_str)
                if exp_val < 0 or exp_val > 50:
                    row_errors.append({'row': idx, 'field': 'experience_years', 'message': 'Experience years must be between 0 and 50'})
            except ValueError:
                row_errors.append({'row': idx, 'field': 'experience_years', 'message': 'Experience years must be an integer'})

            # joining_date
            joining_date = None
            try:
                joining_date = datetime.strptime(join_str, '%Y-%m-%d').date()
            except ValueError:
                row_errors.append({'row': idx, 'field': 'joining_date', 'message': "Joining date must be in YYYY-MM-DD format"})

            if row_errors:
                errors.extend(row_errors)
            warnings.extend(row_warnings)

            if not row_errors:
                valid_rows.append({
                    'faculty_id': faculty_id, 'first_name': first_name, 'last_name': last_name,
                    'email': email, 'password': password, 'phone_number': phone_number,
                    'date_of_birth': dob, 'gender': gender, 'department': department,
                    'specialization': specialization, 'qualification': qualification,
                    'experience_years': exp_val, 'joining_date': joining_date,
                })
                csv_emails.add(email)
                csv_faculty_ids.add(faculty_id)

        # --- Import valid rows ---
        imported = 0
        try:
            with transaction.atomic():
                for vr in valid_rows:
                    user = User.objects.create_user(
                        email=vr['email'],
                        password=vr['password'],
                        first_name=vr['first_name'],
                        last_name=vr['last_name'],
                        user_type='faculty'
                    )
                    Faculty.objects.create(
                        user=user,
                        faculty_id=vr['faculty_id'],
                        phone_number=vr['phone_number'],
                        date_of_birth=vr['date_of_birth'],
                        gender=vr['gender'],
                        department=vr['department'],
                        specialization=vr['specialization'],
                        qualification=vr['qualification'],
                        experience_years=vr['experience_years'],
                        joining_date=vr['joining_date'],
                    )
                    imported += 1
        except Exception as e:
            return Response(
                {'success': False, 'error': f'Database error during import: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response({
            'success': True,
            'summary': {
                'total_rows': len(rows),
                'valid_rows': len(valid_rows),
                'imported': imported,
                'errors': len(errors),
                'warnings': len(warnings),
            },
            'details': {
                'errors': errors,
                'warnings': warnings,
            }
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated, IsAdmin], url_path='download-template')
    def download_template(self, request):
        """Generate and return a CSV template file for faculty bulk upload."""
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="faculty_template.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'faculty_id', 'first_name', 'last_name', 'email', 'password',
            'phone_number', 'date_of_birth', 'gender', 'department_code',
            'specialization', 'qualification', 'experience_years', 'joining_date'
        ])
        writer.writerow([
            'FAC2024001', 'Jane', 'Smith', 'jane.smith@university.edu', 'password123',
            '9876543210', '1985-03-20', 'Female', 'CSE',
            'Machine Learning', 'PhD', '10', '2020-01-15'
        ])
        return response


class AdminViewSet(viewsets.ModelViewSet):
    """Admin CRUD endpoints."""
    queryset = AdminProfile.objects.filter(is_active=True).select_related('user', 'department')
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['admin_id', 'user__first_name', 'user__last_name', 'user__email']
    ordering_fields = ['admin_id', 'role', 'created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return AdminListSerializer
        if self.action == 'create':
            return AdminCreateSerializer
        return AdminDetailSerializer

    def get_permissions(self):
        return [IsAuthenticated(), IsAdmin()]
