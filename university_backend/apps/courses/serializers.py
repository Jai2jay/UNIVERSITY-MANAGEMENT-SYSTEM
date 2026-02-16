"""
Course serializers.
"""
from rest_framework import serializers
from .models import Course, CourseAllocation, Enrollment


class CourseListSerializer(serializers.ModelSerializer):
    """Lightweight course serializer."""
    department_name = serializers.CharField(source='department.department_name', read_only=True)

    class Meta:
        model = Course
        fields = [
            'id', 'course_code', 'course_name', 'course_type',
            'credits', 'semester', 'department', 'department_name',
            'is_elective', 'is_active'
        ]


class CourseDetailSerializer(serializers.ModelSerializer):
    """Full course serializer."""
    department_name = serializers.CharField(source='department.department_name', read_only=True)
    prerequisite_courses = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = [
            'id', 'course_code', 'course_name', 'course_type',
            'credits', 'semester', 'department', 'department_name',
            'description', 'prerequisites', 'prerequisite_courses',
            'syllabus_file', 'max_capacity', 'is_elective',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_prerequisite_courses(self, obj):
        return [
            {'id': str(c.id), 'course_code': c.course_code, 'course_name': c.course_name}
            for c in obj.prerequisites.all()
        ]


class CourseCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating courses."""

    class Meta:
        model = Course
        fields = [
            'course_code', 'course_name', 'course_type', 'credits',
            'semester', 'department', 'description', 'prerequisites',
            'syllabus_file', 'max_capacity', 'is_elective'
        ]


class CourseAllocationSerializer(serializers.ModelSerializer):
    """Course allocation serializer."""
    course_code = serializers.CharField(source='course.course_code', read_only=True)
    course_name = serializers.CharField(source='course.course_name', read_only=True)
    course_type = serializers.CharField(source='course.course_type', read_only=True)
    faculty_name = serializers.SerializerMethodField()
    department_name = serializers.CharField(
        source='course.department.department_name', read_only=True
    )

    class Meta:
        model = CourseAllocation
        fields = [
            'id', 'course', 'course_code', 'course_name', 'course_type',
            'faculty', 'faculty_name', 'department_name',
            'academic_year', 'semester', 'year', 'section',
            'is_active', 'allocated_date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'allocated_date', 'created_at', 'updated_at']

    def get_faculty_name(self, obj):
        return obj.faculty.user.full_name

    def validate(self, data):
        # Check faculty workload (max 4 courses per semester)
        faculty = data.get('faculty', getattr(self.instance, 'faculty', None))
        academic_year = data.get('academic_year', getattr(self.instance, 'academic_year', None))
        semester = data.get('semester', getattr(self.instance, 'semester', None))

        if faculty and academic_year and semester:
            existing = CourseAllocation.objects.filter(
                faculty=faculty, academic_year=academic_year,
                semester=semester, is_active=True
            )
            if self.instance:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.count() >= 4:
                raise serializers.ValidationError(
                    'Faculty cannot be allocated more than 4 courses per semester.'
                )
        return data


class BulkCourseAllocationSerializer(serializers.Serializer):
    """Serializer for bulk course allocation."""
    allocations = CourseAllocationSerializer(many=True)


class EnrollmentSerializer(serializers.ModelSerializer):
    """Enrollment serializer."""
    student_name = serializers.SerializerMethodField()
    student_id_display = serializers.CharField(source='student.student_id', read_only=True)
    course_code = serializers.CharField(source='course.course_code', read_only=True)
    course_name = serializers.CharField(source='course.course_name', read_only=True)

    class Meta:
        model = Enrollment
        fields = [
            'id', 'student', 'student_name', 'student_id_display',
            'course', 'course_code', 'course_name',
            'course_allocation', 'academic_year', 'semester',
            'enrollment_date', 'status', 'grade',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'enrollment_date', 'created_at', 'updated_at']

    def get_student_name(self, obj):
        return obj.student.user.full_name

    def validate(self, data):
        # Check course capacity
        course = data.get('course')
        if course:
            current_enrolled = Enrollment.objects.filter(
                course=course, status='Enrolled', is_active=True
            ).count()
            if current_enrolled >= course.max_capacity:
                raise serializers.ValidationError(
                    f'Course {course.course_code} has reached maximum capacity.'
                )
        return data


class BulkEnrollmentSerializer(serializers.Serializer):
    """Serializer for bulk enrollment."""
    enrollments = EnrollmentSerializer(many=True)
