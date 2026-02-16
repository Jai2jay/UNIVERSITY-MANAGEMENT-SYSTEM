"""
Department admin configuration.
"""
from django.contrib import admin
from .models import Department


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = [
        'department_code', 'department_name', 'building',
        'total_students', 'total_faculty', 'is_active'
    ]
    list_filter = ['is_active', 'building']
    search_fields = ['department_code', 'department_name']
