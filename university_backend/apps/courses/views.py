"""
Course views (Course, CourseAllocation, Enrollment).
"""
import csv
import io
import re
from datetime import datetime

from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.http import HttpResponse

from .models import Course, CourseAllocation, Enrollment
from .serializers import (
    CourseListSerializer, CourseDetailSerializer, CourseCreateSerializer,
    CourseAllocationSerializer, EnrollmentSerializer
)
from apps.authentication.permissions import IsAdmin, IsAdminOrReadOnly, IsAdminOrFaculty
from apps.departments.models import Department
from apps.users.models import Student, Faculty
from apps.users.serializers import StudentListSerializer, FacultyListSerializer


class CourseViewSet(viewsets.ModelViewSet):
    """Course CRUD + nested endpoints."""
    queryset = Course.objects.filter(is_active=True).select_related('department')
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['course_code', 'course_name', 'department__department_code']
    ordering_fields = ['course_code', 'course_name', 'credits', 'semester']

    def get_serializer_class(self):
        if self.action == 'list':
            return CourseListSerializer
        if self.action == 'create':
            return CourseCreateSerializer
        return CourseDetailSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        department = self.request.query_params.get('department')
        semester = self.request.query_params.get('semester')
        course_type = self.request.query_params.get('course_type')

        if department:
            qs = qs.filter(department__department_code=department)
        if semester:
            qs = qs.filter(semester=semester)
        if course_type:
            qs = qs.filter(course_type=course_type)
        return qs

    @action(detail=True, methods=['get'])
    def students(self, request, pk=None):
        """Get students enrolled in this course."""
        course = self.get_object()
        enrollments = Enrollment.objects.filter(
            course=course, status='Enrolled', is_active=True
        ).select_related('student__user')
        students = [e.student for e in enrollments]
        serializer = StudentListSerializer(students, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def faculty(self, request, pk=None):
        """Get faculty teaching this course."""
        course = self.get_object()
        allocations = CourseAllocation.objects.filter(
            course=course, is_active=True
        ).select_related('faculty__user')
        faculty = [a.faculty for a in allocations]
        serializer = FacultyListSerializer(faculty, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'])
    def search(self, request):
        """Search courses with filters."""
        qs = self.get_queryset()
        serializer = CourseListSerializer(qs, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated, IsAdmin], url_path='bulk-upload')
    def bulk_upload(self, request):
        """
        Bulk upload courses from CSV file.
        Validates every row, collects errors/warnings, and imports only valid rows
        inside a database transaction.
        """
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

        existing_codes = set(Course.objects.values_list('course_code', flat=True))
        dept_cache = {d.department_code: d for d in Department.objects.all()}
        csv_codes = set()

        valid_course_types = ('Core', 'Elective', 'Lab', 'Seminar')
        course_code_re = re.compile(r'^[A-Z]{2,5}\d{3,5}$')

        for idx, row in enumerate(rows, start=2):
            row_errors = []
            row_warnings = []

            required_fields = [
                'course_code', 'course_name', 'credits', 'department_code', 'semester'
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

            course_code = row['course_code'].strip()
            course_name = row['course_name'].strip()
            credits_str = row['credits'].strip()
            dept_code = row['department_code'].strip()
            semester_str = row['semester'].strip()
            course_type = (row.get('course_type') or 'Core').strip()
            description = (row.get('description') or '').strip()
            max_capacity_str = (row.get('max_capacity') or '60').strip()
            is_elective_str = (row.get('is_elective') or 'false').strip().lower()

            # course_code format & uniqueness
            if not course_code_re.match(course_code):
                row_errors.append({'row': idx, 'field': 'course_code', 'message': f"Course code '{course_code}' must be 2-5 uppercase letters followed by 3-5 digits (e.g. CSE101)"})
            if course_code in existing_codes or course_code in csv_codes:
                row_errors.append({'row': idx, 'field': 'course_code', 'message': f"Course code '{course_code}' already exists"})

            # course_name length
            if len(course_name) > 200:
                row_errors.append({'row': idx, 'field': 'course_name', 'message': 'Course name must be at most 200 characters'})

            # credits
            credits_val = None
            try:
                credits_val = int(credits_str)
                if credits_val < 1 or credits_val > 6:
                    row_errors.append({'row': idx, 'field': 'credits', 'message': 'Credits must be between 1 and 6'})
            except ValueError:
                row_errors.append({'row': idx, 'field': 'credits', 'message': 'Credits must be an integer'})

            # department
            department = dept_cache.get(dept_code)
            if not department:
                row_errors.append({'row': idx, 'field': 'department_code', 'message': f"Department '{dept_code}' not found"})

            # semester
            semester_val = None
            try:
                semester_val = int(semester_str)
                if semester_val < 1 or semester_val > 8:
                    row_errors.append({'row': idx, 'field': 'semester', 'message': 'Semester must be between 1 and 8'})
            except ValueError:
                row_errors.append({'row': idx, 'field': 'semester', 'message': 'Semester must be an integer'})

            # course_type
            if course_type not in valid_course_types:
                row_warnings.append({'row': idx, 'field': 'course_type', 'message': f"Course type '{course_type}' is not one of {', '.join(valid_course_types)}"})

            # max_capacity
            max_capacity_val = 60
            try:
                max_capacity_val = int(max_capacity_str)
                if max_capacity_val < 1 or max_capacity_val > 500:
                    row_warnings.append({'row': idx, 'field': 'max_capacity', 'message': 'Max capacity should be between 1 and 500'})
            except ValueError:
                row_warnings.append({'row': idx, 'field': 'max_capacity', 'message': 'Max capacity should be an integer; defaulting to 60'})
                max_capacity_val = 60

            # is_elective
            is_elective = is_elective_str in ('true', '1', 'yes')

            if row_errors:
                errors.extend(row_errors)
            warnings.extend(row_warnings)

            if not row_errors:
                valid_rows.append({
                    'course_code': course_code, 'course_name': course_name,
                    'credits': credits_val, 'department': department,
                    'semester': semester_val, 'course_type': course_type,
                    'description': description, 'max_capacity': max_capacity_val,
                    'is_elective': is_elective,
                })
                csv_codes.add(course_code)

        # --- Import valid rows ---
        imported = 0
        try:
            with transaction.atomic():
                for vr in valid_rows:
                    Course.objects.create(
                        course_code=vr['course_code'],
                        course_name=vr['course_name'],
                        credits=vr['credits'],
                        department=vr['department'],
                        semester=vr['semester'],
                        course_type=vr['course_type'],
                        description=vr['description'],
                        max_capacity=vr['max_capacity'],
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
        """Generate and return a CSV template file for course bulk upload."""
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="courses_template.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'course_code', 'course_name', 'credits', 'department_code',
            'semester', 'course_type', 'description', 'max_capacity'
        ])
        writer.writerow([
            'CSE101', 'Introduction to Computer Science', '4', 'CSE',
            '1', 'Core', 'Fundamentals of CS and programming', '60'
        ])
        return response


class CourseAllocationViewSet(viewsets.ModelViewSet):
    """Course allocation CRUD."""
    queryset = CourseAllocation.objects.filter(is_active=True).select_related(
        'course', 'faculty__user', 'course__department'
    )
    serializer_class = CourseAllocationSerializer
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['course__course_code', 'faculty__user__first_name', 'academic_year']
    ordering_fields = ['academic_year', 'course__course_code']

    def get_queryset(self):
        qs = super().get_queryset()
        academic_year = self.request.query_params.get('academic_year')
        semester = self.request.query_params.get('semester')

        if academic_year:
            qs = qs.filter(academic_year=academic_year)
        if semester:
            qs = qs.filter(semester=semester)
        return qs

    @action(detail=False, methods=['post'], url_path='bulk-allocate')
    def bulk_allocate(self, request):
        """Bulk allocate courses to faculty."""
        allocations_data = request.data.get('allocations', [])
        created = []
        errors = []

        for idx, alloc_data in enumerate(allocations_data):
            serializer = CourseAllocationSerializer(data=alloc_data)
            if serializer.is_valid():
                serializer.save()
                created.append(serializer.data)
            else:
                errors.append({'index': idx, 'errors': serializer.errors})

        return Response({
            'success': len(errors) == 0,
            'message': f'{len(created)} allocations created, {len(errors)} failed.',
            'created': created,
            'errors': errors,
        }, status=status.HTTP_201_CREATED if created else status.HTTP_400_BAD_REQUEST)


class EnrollmentViewSet(viewsets.ModelViewSet):
    """Enrollment CRUD."""
    queryset = Enrollment.objects.filter(is_active=True).select_related(
        'student__user', 'course', 'course_allocation'
    )
    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['student__student_id', 'course__course_code', 'academic_year']
    ordering_fields = ['enrollment_date', 'academic_year']

    def get_queryset(self):
        qs = super().get_queryset()
        academic_year = self.request.query_params.get('academic_year')
        semester = self.request.query_params.get('semester')
        student_id = self.request.query_params.get('student_id')

        if academic_year:
            qs = qs.filter(academic_year=academic_year)
        if semester:
            qs = qs.filter(semester=semester)
        if student_id:
            qs = qs.filter(student_id=student_id)
        return qs

    @action(detail=False, methods=['post'], url_path='bulk-enroll')
    def bulk_enroll(self, request):
        """Bulk enroll students."""
        enrollments_data = request.data.get('enrollments', [])
        created = []
        errors = []

        for idx, enroll_data in enumerate(enrollments_data):
            serializer = EnrollmentSerializer(data=enroll_data)
            if serializer.is_valid():
                serializer.save()
                created.append(serializer.data)
            else:
                errors.append({'index': idx, 'errors': serializer.errors})

        return Response({
            'success': len(errors) == 0,
            'message': f'{len(created)} enrollments created, {len(errors)} failed.',
            'created': created,
            'errors': errors,
        }, status=status.HTTP_201_CREATED if created else status.HTTP_400_BAD_REQUEST)
