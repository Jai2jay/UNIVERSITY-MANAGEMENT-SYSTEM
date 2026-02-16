"""
Timetable views.
"""
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.http import HttpResponse
import pandas as pd
import io

from .models import Room, Timetable
from .serializers import (
    RoomSerializer, TimetableSerializer, TimetableGenerateSerializer,
    ConflictCheckSerializer
)
from apps.authentication.permissions import IsAdmin, IsAdminOrReadOnly


class RoomViewSet(viewsets.ModelViewSet):
    """Room CRUD."""
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['room_number', 'room_name', 'building']
    ordering_fields = ['room_number', 'capacity', 'building']

    @action(detail=False, methods=['get'])
    def available(self, request):
        """Get available rooms for a specific day/time."""
        day = request.query_params.get('day')
        start_time = request.query_params.get('start_time')
        end_time = request.query_params.get('end_time')
        room_type = request.query_params.get('room_type')
        min_capacity = request.query_params.get('min_capacity')

        rooms = Room.objects.filter(is_available=True)

        if room_type:
            rooms = rooms.filter(room_type=room_type)
        if min_capacity:
            rooms = rooms.filter(capacity__gte=int(min_capacity))

        if day and start_time and end_time:
            occupied_room_ids = Timetable.objects.filter(
                day_of_week=day, is_active=True,
                start_time__lt=end_time, end_time__gt=start_time
            ).values_list('room_id', flat=True)
            rooms = rooms.exclude(id__in=occupied_room_ids)

        serializer = RoomSerializer(rooms, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], url_path='bulk-upload')
    def bulk_upload(self, request):
        """
        Bulk upload rooms from CSV/Excel.
        Expected columns: room_number, room_name, building, floor, capacity, room_type, has_projector, has_ac
        """
        if 'file' not in request.FILES:
            return Response(
                {'success': False, 'error': {'message': 'No file provided'}},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        file = request.FILES['file']
        try:
            if file.name.endswith('.csv'):
                df = pd.read_csv(file)
            elif file.name.endswith(('.xlsx', '.xls')):
                df = pd.read_excel(file)
            else:
                return Response(
                    {'success': False, 'error': {'message': 'Invalid file format'}},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            created_count = 0
            errors = []
            
            for index, row in df.iterrows():
                try:
                    Room.objects.create(
                        room_number=row['room_number'],
                        room_name=row.get('room_name', ''),
                        building=row['building'],
                        floor=int(row.get('floor', 1)),
                        capacity=int(row['capacity']),
                        room_type=row.get('room_type', 'Classroom'),
                        has_projector=str(row.get('has_projector', 'False')).lower() == 'true',
                        has_ac=str(row.get('has_ac', 'False')).lower() == 'true'
                    )
                    created_count += 1
                except Exception as e:
                    errors.append(f"Row {index + 2}: {str(e)}")
            
            return Response({
                'success': True,
                'message': f'Successfully created {created_count} rooms',
                'created_count': created_count,
                'errors': errors
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return Response(
                {'success': False, 'error': {'message': str(e)}},
                status=status.HTTP_400_BAD_REQUEST
            )


class TimetableViewSet(viewsets.ModelViewSet):
    """Timetable CRUD + generation."""
    queryset = Timetable.objects.filter(is_active=True).select_related(
        'course_allocation__course', 'course_allocation__faculty__user', 'room'
    )
    serializer_class = TimetableSerializer
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['course_allocation__course__course_code', 'room__room_number']
    ordering_fields = ['day_of_week', 'start_time']

    def get_queryset(self):
        qs = super().get_queryset()
        academic_year = self.request.query_params.get('academic_year')
        semester = self.request.query_params.get('semester')
        day = self.request.query_params.get('day')

        if academic_year:
            qs = qs.filter(academic_year=academic_year)
        if semester:
            qs = qs.filter(semester=semester)
        if day:
            qs = qs.filter(day_of_week=day)
        return qs

    @action(detail=False, methods=['post'])
    def generate(self, request):
        """Generate timetable synchronously."""
        serializer = TimetableGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        from .algorithms import generate_timetable
        try:
            result = generate_timetable(
                academic_year=data['academic_year'],
                semester=data['semester'],
                time_slots=data.get('time_slots'),
                working_days=data.get('working_days'),
            )

            return Response({
                'success': result.get('success', False),
                'message': result.get('message', 'Timetable generation completed'),
                'data': {
                    'total_slots_created': result.get('total_slots_created', 0),
                    'courses_scheduled': result.get('courses_scheduled', 0),
                    'conflicts': result.get('conflicts', []),
                    'unscheduled_courses': result.get('unscheduled_courses', []),
                },
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                'success': False,
                'message': f'Timetable generation failed: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)')
    def student_timetable(self, request, student_id=None):
        """Get timetable for a specific student."""
        from apps.courses.models import Enrollment
        enrollments = Enrollment.objects.filter(
            student_id=student_id, status='Enrolled', is_active=True
        )
        allocation_ids = enrollments.values_list('course_allocation_id', flat=True)
        timetable = self.get_queryset().filter(course_allocation_id__in=allocation_ids)
        serializer = TimetableSerializer(timetable, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='faculty/(?P<faculty_id>[^/.]+)')
    def faculty_timetable(self, request, faculty_id=None):
        """Get timetable for a specific faculty."""
        timetable = self.get_queryset().filter(
            course_allocation__faculty_id=faculty_id
        )
        serializer = TimetableSerializer(timetable, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='room/(?P<room_id>[^/.]+)')
    def room_timetable(self, request, room_id=None):
        """Get timetable for a specific room."""
        timetable = self.get_queryset().filter(room_id=room_id)
        serializer = TimetableSerializer(timetable, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], url_path='check-conflicts')
    def check_conflicts(self, request):
        """Check for conflicts with a proposed slot."""
        serializer = ConflictCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        from .algorithms import check_conflicts as algo_check
        data = serializer.validated_data
        conflicts = algo_check(
            course_allocation_id=data['course_allocation'],
            room_id=data['room'],
            day=data['day_of_week'],
            start_time=data['start_time'],
            end_time=data['end_time'],
            academic_year=data['academic_year'],
            semester=data['semester'],
        )

        return Response({
            'success': len(conflicts) == 0,
            'conflicts': conflicts,
            'message': 'No conflicts found' if not conflicts else f'{len(conflicts)} conflict(s) found',
        })

    @action(detail=False, methods=['get'], url_path='download/pdf')
    def download_pdf(self, request):
        """Download timetable as PDF."""
        academic_year = request.query_params.get('academic_year', '2024-2025')
        semester = request.query_params.get('semester', 'Fall')

        from utils.pdf_generator import generate_timetable_pdf

        qs = self.get_queryset().filter(
            academic_year=academic_year, semester=semester
        )

        timetable_data = []
        for entry in qs:
            timetable_data.append({
                'day': entry.day_of_week,
                'start_time': entry.start_time.strftime('%H:%M'),
                'end_time': entry.end_time.strftime('%H:%M'),
                'course_code': entry.course_allocation.course.course_code,
                'room': entry.room.room_number,
                'faculty': entry.course_allocation.faculty.user.full_name,
            })

        buffer = generate_timetable_pdf(timetable_data, academic_year, semester)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="timetable_{academic_year}_{semester}.pdf"'
        return response

    @action(detail=False, methods=['post'], url_path='clone')
    def clone_timetable(self, request):
        """Clone timetable from previous semester."""
        source_year = request.data.get('source_academic_year')
        source_semester = request.data.get('source_semester')
        target_year = request.data.get('target_academic_year')
        target_semester = request.data.get('target_semester')
        
        if not all([source_year, source_semester, target_year, target_semester]):
            return Response(
                {'success': False, 'error': {'message': 'All fields required'}},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        source_slots = Timetable.objects.filter(
            academic_year=source_year,
            semester=source_semester,
            is_active=True
        )
        
        if not source_slots.exists():
            return Response(
                {'success': False, 'error': {'message': 'No timetable found for source semester'}},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check if target timetable already exists
        if Timetable.objects.filter(academic_year=target_year, semester=target_semester).exists():
            return Response(
                {'success': False, 'error': {'message': 'Target semester timetable already exists. Delete it first.'}},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        cloned_count = 0
        errors = []
        
        for slot in source_slots:
            try:
                Timetable.objects.create(
                    course_allocation=slot.course_allocation,
                    room=slot.room,
                    day_of_week=slot.day_of_week,
                    start_time=slot.start_time,
                    end_time=slot.end_time,
                    academic_year=target_year,
                    semester=target_semester
                )
                cloned_count += 1
            except Exception as e:
                errors.append(f"Slot {slot.id}: {str(e)}")
        
        return Response({
            'success': True,
            'message': f'Cloned {cloned_count} timetable slots from {source_year} {source_semester} to {target_year} {target_semester}',
            'cloned_count': cloned_count,
            'errors': errors
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='bulk-upload')
    def bulk_upload(self, request):
        """
        Bulk upload timetable from CSV/Excel.
        Expected columns: course_code, faculty_id, room_number, day_of_week, start_time, end_time, academic_year, semester
        """
        if 'file' not in request.FILES:
            return Response(
                {'success': False, 'error': {'message': 'No file provided'}},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        file = request.FILES['file']
        try:
            if file.name.endswith('.csv'):
                df = pd.read_csv(file)
            elif file.name.endswith(('.xlsx', '.xls')):
                df = pd.read_excel(file)
            else:
                return Response(
                    {'success': False, 'error': {'message': 'Invalid file format'}},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            from apps.courses.models import Course, CourseAllocation
            from apps.users.models import Faculty
            
            created_count = 0
            errors = []
            
            for index, row in df.iterrows():
                try:
                    course = Course.objects.get(course_code=row['course_code'])
                    faculty = Faculty.objects.get(faculty_id=row['faculty_id'])
                    room = Room.objects.get(room_number=row['room_number'])
                    
                    # Find or get course allocation
                    allocation = CourseAllocation.objects.filter(
                        course=course,
                        faculty=faculty,
                        academic_year=row['academic_year'],
                        semester=row['semester']
                    ).first()
                    
                    if not allocation:
                        allocation = CourseAllocation.objects.create(
                            course=course,
                            faculty=faculty,
                            academic_year=row['academic_year'],
                            semester=row['semester']
                        )
                    
                    Timetable.objects.create(
                        course_allocation=allocation,
                        room=room,
                        day_of_week=row['day_of_week'],
                        start_time=row['start_time'],
                        end_time=row['end_time'],
                        academic_year=row['academic_year'],
                        semester=row['semester']
                    )
                    created_count += 1
                except Exception as e:
                    errors.append(f"Row {index + 2}: {str(e)}")
            
            return Response({
                'success': True,
                'message': f'Successfully created {created_count} timetable entries',
                'created_count': created_count,
                'errors': errors
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return Response(
                {'success': False, 'error': {'message': str(e)}},
                status=status.HTTP_400_BAD_REQUEST
            )
