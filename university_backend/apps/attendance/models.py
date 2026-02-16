"""
Attendance model for the University Management System.
"""
import uuid
from django.db import models

ATTENDANCE_STATUS_CHOICES = (
    ('Present', 'Present'),
    ('Absent', 'Absent'),
    ('Late', 'Late'),
    ('Excused', 'Excused'),
)


class Attendance(models.Model):
    """Attendance model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        'users.Student', on_delete=models.CASCADE, related_name='attendance_records'
    )
    course_allocation = models.ForeignKey(
        'courses.CourseAllocation', on_delete=models.CASCADE, related_name='attendance_records'
    )
    date = models.DateField()
    status = models.CharField(max_length=10, choices=ATTENDANCE_STATUS_CHOICES)
    marked_by = models.ForeignKey(
        'users.Faculty', on_delete=models.CASCADE, related_name='marked_attendance'
    )
    remarks = models.TextField(blank=True, null=True)
    marked_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'attendance'
        unique_together = ('student', 'course_allocation', 'date')
        ordering = ['-date', 'student__student_id']

    def __str__(self):
        return f"{self.student.student_id} - {self.course_allocation.course.course_code} - {self.date} ({self.status})"

    def clean(self):
        from django.core.exceptions import ValidationError
        from django.utils import timezone
        if self.date and self.date > timezone.now().date():
            raise ValidationError('Cannot mark attendance for future dates.')
