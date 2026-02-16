"""
Timetable and Room models for the University Management System.
"""
import uuid
from django.db import models
from utils.validators import validate_working_hours

ROOM_TYPE_CHOICES = (
    ('Classroom', 'Classroom'),
    ('Lab', 'Lab'),
    ('Auditorium', 'Auditorium'),
    ('Seminar Hall', 'Seminar Hall'),
)

DAY_CHOICES = (
    ('Monday', 'Monday'),
    ('Tuesday', 'Tuesday'),
    ('Wednesday', 'Wednesday'),
    ('Thursday', 'Thursday'),
    ('Friday', 'Friday'),
    ('Saturday', 'Saturday'),
)

SEMESTER_CHOICES = (
    ('Fall', 'Fall'),
    ('Spring', 'Spring'),
    ('Summer', 'Summer'),
)


class Room(models.Model):
    """Room model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room_number = models.CharField(max_length=20, unique=True)
    room_name = models.CharField(max_length=100)
    building = models.CharField(max_length=100)
    room_type = models.CharField(max_length=20, choices=ROOM_TYPE_CHOICES)
    capacity = models.IntegerField()
    floor = models.IntegerField()
    has_projector = models.BooleanField(default=False)
    has_ac = models.BooleanField(default=False)
    has_computers = models.BooleanField(default=False)
    number_of_computers = models.IntegerField(default=0)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'rooms'
        ordering = ['building', 'room_number']

    def __str__(self):
        return f"{self.room_number} - {self.room_name} ({self.building})"


class Timetable(models.Model):
    """Timetable model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    course_allocation = models.ForeignKey(
        'courses.CourseAllocation', on_delete=models.CASCADE, related_name='timetable_slots'
    )
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='timetable_slots')
    day_of_week = models.CharField(max_length=10, choices=DAY_CHOICES)
    start_time = models.TimeField(validators=[validate_working_hours])
    end_time = models.TimeField(validators=[validate_working_hours])
    academic_year = models.CharField(max_length=20)
    semester = models.CharField(max_length=10, choices=SEMESTER_CHOICES)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'timetables'
        ordering = ['day_of_week', 'start_time']

    def __str__(self):
        return (
            f"{self.course_allocation.course.course_code} - "
            f"{self.day_of_week} {self.start_time}-{self.end_time} "
            f"({self.room.room_number})"
        )

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.start_time and self.end_time and self.start_time >= self.end_time:
            raise ValidationError('Start time must be before end time.')
