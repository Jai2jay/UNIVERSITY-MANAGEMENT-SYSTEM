"""
Department model for the University Management System.
"""
import uuid
from django.db import models


class Department(models.Model):
    """Department model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    department_code = models.CharField(max_length=20, unique=True)
    department_name = models.CharField(max_length=200)
    building = models.CharField(max_length=100)
    head_of_department = models.ForeignKey(
        'users.Faculty', on_delete=models.SET_NULL,
        related_name='headed_departments', blank=True, null=True
    )
    established_year = models.IntegerField()
    total_students = models.IntegerField(default=0)
    total_faculty = models.IntegerField(default=0)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'departments'
        ordering = ['department_code']

    def __str__(self):
        return f"{self.department_code} - {self.department_name}"

    def update_counts(self):
        """Update student and faculty counts."""
        self.total_students = self.students.filter(is_active=True).count()
        self.total_faculty = self.faculty_members.filter(is_active=True).count()
        self.save(update_fields=['total_students', 'total_faculty'])
