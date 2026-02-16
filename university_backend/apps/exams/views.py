"""
Exam views.
"""
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.http import HttpResponse
from datetime import date

from .models import Exam, ExamSupervision
from .serializers import (
    ExamListSerializer, ExamDetailSerializer, ExamCreateSerializer,
    ExamSupervisionSerializer, GenerateExamScheduleSerializer
)
from apps.authentication.permissions import IsAdmin, IsAdminOrReadOnly


class ExamViewSet(viewsets.ModelViewSet):
    """Exam CRUD + scheduling."""
    queryset = Exam.objects.filter(is_active=True).select_related('course', 'room')
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['exam_name', 'course__course_code', 'course__course_name']
    ordering_fields = ['exam_date', 'start_time', 'course__course_code']

    def get_serializer_class(self):
        if self.action == 'list':
            return ExamListSerializer
        if self.action == 'create':
            return ExamCreateSerializer
        return ExamDetailSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        academic_year = self.request.query_params.get('academic_year')
        semester = self.request.query_params.get('semester')
        exam_type = self.request.query_params.get('exam_type')

        if academic_year:
            qs = qs.filter(academic_year=academic_year)
        if semester:
            qs = qs.filter(semester=semester)
        if exam_type:
            qs = qs.filter(exam_type=exam_type)
        return qs

    @action(detail=False, methods=['post'], url_path='generate-schedule')
    def generate_schedule(self, request):
        """Generate exam schedule synchronously."""
        serializer = GenerateExamScheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        from .algorithms import generate_exam_schedule
        try:
            result = generate_exam_schedule(
                academic_year=data['academic_year'],
                semester=data['semester'],
                exam_type=data['exam_type'],
                start_date=data['start_date'],
                end_date=data['end_date'],
                time_slots=data.get('time_slots'),
            )

            return Response({
                'success': result.get('success', False),
                'message': result.get('message', 'Exam schedule generation completed'),
                'data': {
                    'exams_scheduled': result.get('exams_scheduled', 0),
                    'conflicts': result.get('conflicts', []),
                    'unscheduled': result.get('unscheduled', []),
                },
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                'success': False,
                'message': f'Exam schedule generation failed: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)')
    def student_exams(self, request, student_id=None):
        """Get exams for a specific student."""
        from apps.courses.models import Enrollment
        enrollments = Enrollment.objects.filter(
            student_id=student_id, status='Enrolled', is_active=True
        )
        course_ids = enrollments.values_list('course_id', flat=True)
        exams = self.get_queryset().filter(course_id__in=course_ids)
        serializer = ExamListSerializer(exams, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='faculty/(?P<faculty_id>[^/.]+)')
    def faculty_exams(self, request, faculty_id=None):
        """Get exams supervised by a faculty member."""
        supervision_exam_ids = ExamSupervision.objects.filter(
            faculty_id=faculty_id
        ).values_list('exam_id', flat=True)
        exams = self.get_queryset().filter(id__in=supervision_exam_ids)
        serializer = ExamListSerializer(exams, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], url_path='check-conflicts')
    def check_conflicts(self, request):
        """Check for exam conflicts."""
        from .algorithms import check_exam_conflicts
        conflicts = check_exam_conflicts(
            course_id=request.data.get('course_id'),
            exam_date=request.data.get('exam_date'),
            start_time=request.data.get('start_time'),
            end_time=request.data.get('end_time'),
            room_id=request.data.get('room_id'),
        )
        return Response({
            'success': len(conflicts) == 0,
            'conflicts': conflicts,
            'message': 'No conflicts found' if not conflicts else f'{len(conflicts)} conflict(s) found',
        })

    @action(detail=False, methods=['get'], url_path='download/pdf')
    def download_pdf(self, request):
        """Download exam schedule as PDF."""
        academic_year = request.query_params.get('academic_year', '2024-2025')
        semester = request.query_params.get('semester', 'Fall')
        exam_type = request.query_params.get('exam_type', 'Mid-Term')

        from utils.pdf_generator import generate_exam_schedule_pdf

        exams = self.get_queryset().filter(
            academic_year=academic_year, semester=semester, exam_type=exam_type
        )

        exam_data = []
        for exam in exams:
            exam_data.append({
                'date': str(exam.exam_date),
                'start_time': str(exam.start_time),
                'end_time': str(exam.end_time),
                'course_code': exam.course.course_code,
                'course_name': exam.course.course_name,
                'room': exam.room.room_number,
                'duration': exam.duration_minutes,
            })

        buffer = generate_exam_schedule_pdf(exam_data, academic_year, semester, exam_type)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = (
            f'attachment; filename="exam_schedule_{academic_year}_{semester}_{exam_type}.pdf"'
        )
        return response


class ExamSupervisionViewSet(viewsets.ModelViewSet):
    """Exam supervision CRUD."""
    queryset = ExamSupervision.objects.all().select_related('exam', 'faculty__user')
    serializer_class = ExamSupervisionSerializer
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['exam__exam_name', 'faculty__user__first_name']
    http_method_names = ['get', 'post', 'delete', 'head', 'options']
