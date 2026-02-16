"""
Exam admin configuration.
"""
from django.contrib import admin
from .models import Exam, ExamSupervision


@admin.register(Exam)
class ExamAdmin(admin.ModelAdmin):
    list_display = [
        'exam_name', 'exam_type', 'course', 'exam_date',
        'start_time', 'end_time', 'room', 'is_active'
    ]
    list_filter = ['exam_type', 'academic_year', 'semester', 'is_active']
    search_fields = ['exam_name', 'course__course_code']


@admin.register(ExamSupervision)
class ExamSupervisionAdmin(admin.ModelAdmin):
    list_display = ['exam', 'faculty', 'supervision_role']
    list_filter = ['supervision_role']
