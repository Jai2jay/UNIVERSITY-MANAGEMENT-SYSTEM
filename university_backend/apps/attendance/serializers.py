"""
Attendance serializers.
"""
from rest_framework import serializers
from .models import Attendance


class AttendanceSerializer(serializers.ModelSerializer):
    """Attendance serializer."""
    student_name = serializers.SerializerMethodField()
    student_id_display = serializers.CharField(source='student.student_id', read_only=True)
    course_code = serializers.CharField(
        source='course_allocation.course.course_code', read_only=True
    )
    course_name = serializers.CharField(
        source='course_allocation.course.course_name', read_only=True
    )
    marked_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Attendance
        fields = [
            'id', 'student', 'student_name', 'student_id_display',
            'course_allocation', 'course_code', 'course_name',
            'date', 'status', 'marked_by', 'marked_by_name',
            'remarks', 'marked_at', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'marked_at', 'created_at', 'updated_at']

    def get_student_name(self, obj):
        return obj.student.user.full_name

    def get_marked_by_name(self, obj):
        return obj.marked_by.user.full_name


class AttendanceRecordSerializer(serializers.Serializer):
    """Single attendance record for bulk marking."""
    student_id = serializers.UUIDField()
    status = serializers.ChoiceField(choices=['Present', 'Absent', 'Late', 'Excused'])
    remarks = serializers.CharField(required=False, allow_blank=True, default='')


class MarkAttendanceSerializer(serializers.Serializer):
    """Serializer for marking attendance (bulk)."""
    course_allocation_id = serializers.UUIDField()
    date = serializers.DateField()
    attendance_records = AttendanceRecordSerializer(many=True)

    def validate_date(self, value):
        from django.utils import timezone
        if value > timezone.now().date():
            raise serializers.ValidationError('Cannot mark attendance for future dates.')
        return value


class AttendanceSummarySerializer(serializers.Serializer):
    """Attendance summary for a student in a course."""
    course_code = serializers.CharField()
    course_name = serializers.CharField()
    total_classes = serializers.IntegerField()
    attended = serializers.IntegerField()
    percentage = serializers.FloatField()
    status = serializers.CharField()


class StudentAttendanceSummarySerializer(serializers.Serializer):
    """Overall attendance summary for a student."""
    student = serializers.DictField()
    courses = AttendanceSummarySerializer(many=True)
    overall_percentage = serializers.FloatField()
