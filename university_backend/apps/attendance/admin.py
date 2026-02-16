from django.contrib import admin
from .models import Attendance


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ('student', 'course_allocation', 'date', 'status', 'marked_by')
    list_filter = ('status', 'date')
    search_fields = ('student__student_id', 'course_allocation__course__course_name')
    date_hierarchy = 'date'
