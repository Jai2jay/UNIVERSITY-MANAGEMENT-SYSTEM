"""
Attendance views.
"""
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

from .models import Attendance
from .serializers import (
    AttendanceSerializer, MarkAttendanceSerializer, AttendanceSummarySerializer
)
from apps.authentication.permissions import IsAdminOrFaculty, IsAdmin
from apps.users.models import Student, Faculty
from apps.courses.models import CourseAllocation, Enrollment


class AttendanceViewSet(viewsets.ModelViewSet):
    """Attendance CRUD + bulk marking."""
    queryset = Attendance.objects.all().select_related(
        'student__user', 'course_allocation__course', 'marked_by__user'
    )
    serializer_class = AttendanceSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['student__student_id', 'course_allocation__course__course_code']
    ordering_fields = ['date', 'student__student_id']

    def get_queryset(self):
        qs = super().get_queryset()
        date = self.request.query_params.get('date')
        course_allocation_id = self.request.query_params.get('course_allocation_id')
        student_id = self.request.query_params.get('student_id')

        if date:
            qs = qs.filter(date=date)
        if course_allocation_id:
            qs = qs.filter(course_allocation_id=course_allocation_id)
        if student_id:
            qs = qs.filter(student_id=student_id)
        return qs

    @action(detail=False, methods=['post'])
    def mark(self, request):
        """Mark attendance for a class session."""
        serializer = MarkAttendanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        try:
            allocation = CourseAllocation.objects.get(id=data['course_allocation_id'])
        except CourseAllocation.DoesNotExist:
            return Response(
                {'success': False, 'error': {'message': 'Course allocation not found.'}},
                status=status.HTTP_404_NOT_FOUND
            )

        # Get faculty
        try:
            faculty = request.user.faculty_profile
        except Exception:
            return Response(
                {'success': False, 'error': {'message': 'Only faculty can mark attendance.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        if allocation.faculty != faculty:
            return Response(
                {'success': False, 'error': {'message': 'Not authorized for this course.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        marked_count = 0
        warnings = []

        for record in data['attendance_records']:
            try:
                student = Student.objects.get(id=record['student_id'])
            except Student.DoesNotExist:
                continue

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

            # Check percentage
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

    @action(detail=False, methods=['post'], url_path='bulk-mark')
    def bulk_mark(self, request):
        """Alias for mark."""
        return self.mark(request)

    @action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)')
    def student_attendance(self, request, student_id=None):
        """Get attendance records for a student."""
        records = self.get_queryset().filter(student_id=student_id)
        serializer = AttendanceSerializer(records, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='course/(?P<course_id>[^/.]+)')
    def course_attendance(self, request, course_id=None):
        """Get attendance records for a course."""
        records = self.get_queryset().filter(
            course_allocation__course_id=course_id
        )
        serializer = AttendanceSerializer(records, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='summary/(?P<student_id>[^/.]+)')
    def summary(self, request, student_id=None):
        """Get attendance summary for a student."""
        try:
            student = Student.objects.get(id=student_id)
        except Student.DoesNotExist:
            return Response(
                {'success': False, 'error': {'message': 'Student not found.'}},
                status=status.HTTP_404_NOT_FOUND
            )

        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        ).select_related('course_allocation__course')

        courses = []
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

            courses.append({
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
                    'id': str(student.id),
                    'student_id': student.student_id,
                    'name': student.user.full_name,
                    'department': student.department.department_name,
                    'year': student.year,
                    'section': student.section,
                },
                'courses': courses,
                'overall_percentage': round(overall, 1),
            }
        })

    @action(detail=False, methods=['get'])
    def report(self, request):
        """Attendance report with optional filters."""
        academic_year = request.query_params.get('academic_year')
        semester = request.query_params.get('semester')
        department_id = request.query_params.get('department_id')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')

        qs = self.get_queryset()
        if academic_year:
            qs = qs.filter(course_allocation__academic_year=academic_year)
        if semester:
            qs = qs.filter(course_allocation__semester=semester)
        if department_id:
            qs = qs.filter(student__department_id=department_id)
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)

        total = qs.count()
        present = qs.filter(status='Present').count()
        absent = qs.filter(status='Absent').count()
        late = qs.filter(status='Late').count()
        excused = qs.filter(status='Excused').count()

        return Response({
            'success': True,
            'data': {
                'total_records': total,
                'present': present,
                'absent': absent,
                'late': late,
                'excused': excused,
                'attendance_rate': round((present + late) / total * 100, 1) if total > 0 else 0,
            }
        })
