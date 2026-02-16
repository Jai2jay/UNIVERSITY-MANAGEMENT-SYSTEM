"""
Dashboard serializers.
"""
from rest_framework import serializers


class TodayClassSerializer(serializers.Serializer):
    course_name = serializers.CharField()
    course_code = serializers.CharField()
    time = serializers.CharField()
    room = serializers.CharField()
    faculty = serializers.CharField()
    type = serializers.CharField()


class CourseAttendanceSummarySerializer(serializers.Serializer):
    course_name = serializers.CharField()
    course_code = serializers.CharField()
    total_classes = serializers.IntegerField()
    attended = serializers.IntegerField()
    percentage = serializers.FloatField()
    status = serializers.CharField()


class AttendanceSummarySerializer(serializers.Serializer):
    overall_percentage = serializers.FloatField()
    status = serializers.CharField()
    courses = CourseAttendanceSummarySerializer(many=True)


class EnrolledCourseSerializer(serializers.Serializer):
    course_code = serializers.CharField()
    course_name = serializers.CharField()
    credits = serializers.IntegerField()
    faculty = serializers.CharField()
    type = serializers.CharField()


class UpcomingExamSerializer(serializers.Serializer):
    course_name = serializers.CharField()
    exam_type = serializers.CharField()
    date = serializers.DateField()
    time = serializers.CharField()
    room = serializers.CharField()
    days_remaining = serializers.IntegerField()


class NotificationBriefSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    message = serializers.CharField()
    type = serializers.CharField()
    priority = serializers.CharField()
    is_read = serializers.BooleanField()
    created_at = serializers.DateTimeField()


class StudentDashboardSerializer(serializers.Serializer):
    student = serializers.DictField()
    today_classes = TodayClassSerializer(many=True)
    attendance_summary = AttendanceSummarySerializer()
    enrolled_courses = EnrolledCourseSerializer(many=True)
    upcoming_exams = UpcomingExamSerializer(many=True)
    notifications = NotificationBriefSerializer(many=True)
    attendance_warnings = serializers.ListField(child=serializers.DictField())


class FacultyDashboardSerializer(serializers.Serializer):
    faculty = serializers.DictField()
    today_classes = TodayClassSerializer(many=True)
    courses_teaching = serializers.ListField(child=serializers.DictField())
    upcoming_exams = UpcomingExamSerializer(many=True)
    total_students = serializers.IntegerField()
    notifications = NotificationBriefSerializer(many=True)


class AdminDashboardSerializer(serializers.Serializer):
    total_students = serializers.IntegerField()
    total_faculty = serializers.IntegerField()
    total_departments = serializers.IntegerField()
    total_courses = serializers.IntegerField()
    total_rooms = serializers.IntegerField()
    recent_notifications = NotificationBriefSerializer(many=True)
    department_stats = serializers.ListField(child=serializers.DictField())
    attendance_overview = serializers.DictField()
