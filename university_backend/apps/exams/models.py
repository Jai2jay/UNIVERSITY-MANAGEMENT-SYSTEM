"""
Exam models for the University Management System.
"""
import uuid
from django.db import models
from utils.validators import validate_duration_minutes

EXAM_TYPE_CHOICES = (
    ('Mid-Term', 'Mid-Term'),
    ('End-Term', 'End-Term'),
    ('Quiz', 'Quiz'),
    ('Assignment', 'Assignment'),
)

SEMESTER_CHOICES = (
    ('Fall', 'Fall'),
    ('Spring', 'Spring'),
    ('Summer', 'Summer'),
)

SUPERVISION_ROLE_CHOICES = (
    ('Primary', 'Primary'),
    ('Assistant', 'Assistant'),
)


class Exam(models.Model):
    """Exam model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    exam_name = models.CharField(max_length=200)
    exam_type = models.CharField(max_length=15, choices=EXAM_TYPE_CHOICES)
    course = models.ForeignKey(
        'courses.Course', on_delete=models.CASCADE, related_name='exams'
    )
    academic_year = models.CharField(max_length=20)
    semester = models.CharField(max_length=10, choices=SEMESTER_CHOICES)
    exam_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    duration_minutes = models.IntegerField(validators=[validate_duration_minutes])
    room = models.ForeignKey(
        'timetable.Room', on_delete=models.CASCADE, related_name='exams'
    )
    total_marks = models.IntegerField()
    instructions = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'exams'
        ordering = ['exam_date', 'start_time']

    def __str__(self):
        return f"{self.exam_name} - {self.course.course_code} ({self.exam_date})"

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.start_time and self.end_time and self.start_time >= self.end_time:
            raise ValidationError('Start time must be before end time.')


class ExamSupervision(models.Model):
    """Exam supervision model - links Exam to Faculty supervisors."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    exam = models.ForeignKey(Exam, on_delete=models.CASCADE, related_name='supervisions')
    faculty = models.ForeignKey(
        'users.Faculty', on_delete=models.CASCADE, related_name='exam_supervisions'
    )
    supervision_role = models.CharField(max_length=10, choices=SUPERVISION_ROLE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'exam_supervisions'
        unique_together = ('exam', 'faculty')

    def __str__(self):
        return f"{self.exam.exam_name} - {self.faculty.user.full_name} ({self.supervision_role})"
