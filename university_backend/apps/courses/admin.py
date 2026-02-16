"""
Course admin configuration.
"""
from django.contrib import admin
from .models import Course, CourseAllocation, Enrollment


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ['course_code', 'course_name', 'course_type', 'credits', 'semester', 'department']
    list_filter = ['course_type', 'semester', 'department', 'is_elective']
    search_fields = ['course_code', 'course_name']


@admin.register(CourseAllocation)
class CourseAllocationAdmin(admin.ModelAdmin):
    list_display = ['course', 'faculty', 'academic_year', 'semester', 'year', 'section']
    list_filter = ['academic_year', 'semester', 'is_active']
    search_fields = ['course__course_code', 'faculty__user__first_name']


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ['student', 'course', 'academic_year', 'semester', 'status', 'grade']
    list_filter = ['academic_year', 'semester', 'status']
    search_fields = ['student__student_id', 'course__course_code']
