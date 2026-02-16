"""
User admin configuration.
"""
from django.contrib import admin
from .models import User, Student, Faculty, AdminProfile


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['email', 'first_name', 'last_name', 'user_type', 'is_active']
    list_filter = ['user_type', 'is_active']
    search_fields = ['email', 'first_name', 'last_name']


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ['student_id', 'user', 'department', 'year', 'section', 'is_active']
    list_filter = ['department', 'year', 'section', 'is_active']
    search_fields = ['student_id', 'user__email', 'user__first_name']


@admin.register(Faculty)
class FacultyAdmin(admin.ModelAdmin):
    list_display = ['faculty_id', 'user', 'department', 'specialization', 'qualification']
    list_filter = ['department', 'qualification', 'is_active']
    search_fields = ['faculty_id', 'user__email', 'user__first_name']


@admin.register(AdminProfile)
class AdminProfileAdmin(admin.ModelAdmin):
    list_display = ['admin_id', 'user', 'role', 'department', 'is_active']
    list_filter = ['role', 'is_active']
    search_fields = ['admin_id', 'user__email', 'user__first_name']
