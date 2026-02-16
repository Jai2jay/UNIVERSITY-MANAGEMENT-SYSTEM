"""
Department serializers.
"""
from rest_framework import serializers
from .models import Department


class DepartmentListSerializer(serializers.ModelSerializer):
    """Lightweight department serializer."""
    hod_name = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = [
            'id', 'department_code', 'department_name', 'building',
            'hod_name', 'total_students', 'total_faculty', 'is_active'
        ]

    def get_hod_name(self, obj):
        if obj.head_of_department:
            return obj.head_of_department.user.full_name
        return None


class DepartmentDetailSerializer(serializers.ModelSerializer):
    """Full department serializer."""
    hod_name = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = [
            'id', 'department_code', 'department_name', 'building',
            'head_of_department', 'hod_name', 'established_year',
            'total_students', 'total_faculty', 'description',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'total_students', 'total_faculty', 'created_at', 'updated_at']

    def get_hod_name(self, obj):
        if obj.head_of_department:
            return obj.head_of_department.user.full_name
        return None
