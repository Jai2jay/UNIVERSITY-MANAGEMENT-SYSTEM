"""
Department views.
"""
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
import pandas as pd
import io

from .models import Department
from .serializers import DepartmentListSerializer, DepartmentDetailSerializer
from apps.authentication.permissions import IsAdminOrReadOnly
from apps.users.models import Student, Faculty
from apps.users.serializers import StudentListSerializer, FacultyListSerializer
from apps.courses.models import Course
from apps.courses.serializers import CourseListSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    """Department CRUD + nested endpoints."""
    queryset = Department.objects.filter(is_active=True)
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['department_code', 'department_name']
    ordering_fields = ['department_code', 'department_name', 'established_year']

    def get_serializer_class(self):
        if self.action == 'list':
            return DepartmentListSerializer
        return DepartmentDetailSerializer

    @action(detail=True, methods=['get'])
    def students(self, request, pk=None):
        """Get students in this department."""
        department = self.get_object()
        students = Student.objects.filter(
            department=department, is_active=True
        ).select_related('user')
        serializer = StudentListSerializer(students, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def faculty(self, request, pk=None):
        """Get faculty in this department."""
        department = self.get_object()
        faculty = Faculty.objects.filter(
            department=department, is_active=True
        ).select_related('user')
        serializer = FacultyListSerializer(faculty, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['get'])
    def courses(self, request, pk=None):
        """Get courses in this department."""
        department = self.get_object()
        courses = Course.objects.filter(
            department=department, is_active=True
        )
        serializer = CourseListSerializer(courses, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['post'], url_path='bulk-upload')
    def bulk_upload(self, request):
        """
        Bulk upload departments from CSV/Excel file.
        Expected columns: department_code, department_name, building, established_year, description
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
                    {'success': False, 'error': {'message': 'Invalid file format. Use CSV or Excel'}},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            created_count = 0
            errors = []
            
            for index, row in df.iterrows():
                try:
                    Department.objects.create(
                        department_code=row['department_code'],
                        department_name=row['department_name'],
                        building=row.get('building', ''),
                        established_year=int(row.get('established_year', 2020)),
                        description=row.get('description', '')
                    )
                    created_count += 1
                except Exception as e:
                    errors.append(f"Row {index + 2}: {str(e)}")
            
            return Response({
                'success': True,
                'message': f'Successfully created {created_count} departments',
                'created_count': created_count,
                'errors': errors
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return Response(
                {'success': False, 'error': {'message': str(e)}},
                status=status.HTTP_400_BAD_REQUEST
            )
