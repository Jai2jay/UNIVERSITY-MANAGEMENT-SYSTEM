"""
Course models for the University Management System.
Includes Course, CourseAllocation, and Enrollment.
"""
import uuid
from django.db import models
from utils.validators import validate_credits, validate_semester, validate_max_capacity

COURSE_TYPE_CHOICES = (
    ('Theory', 'Theory'),
    ('Lab', 'Lab'),
    ('Project', 'Project'),
)

SEMESTER_CHOICES = (
    ('Fall', 'Fall'),
    ('Spring', 'Spring'),
    ('Summer', 'Summer'),
)

ENROLLMENT_STATUS_CHOICES = (
    ('Enrolled', 'Enrolled'),
    ('Dropped', 'Dropped'),
    ('Completed', 'Completed'),
)

SECTION_CHOICES = (
    ('A', 'A'),
    ('B', 'B'),
    ('C', 'C'),
    ('D', 'D'),
)


class Course(models.Model):
    """Course model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    course_code = models.CharField(max_length=20, unique=True)
    course_name = models.CharField(max_length=200)
    course_type = models.CharField(max_length=10, choices=COURSE_TYPE_CHOICES)
    credits = models.IntegerField(validators=[validate_credits])
    semester = models.IntegerField(validators=[validate_semester])
    department = models.ForeignKey(
        'departments.Department', on_delete=models.CASCADE, related_name='courses'
    )
    description = models.TextField(blank=True, null=True)
    prerequisites = models.ManyToManyField('self', symmetrical=False, blank=True, related_name='prerequisite_for')
    syllabus_file = models.FileField(upload_to='syllabus/', blank=True, null=True)
    max_capacity = models.IntegerField(default=60, validators=[validate_max_capacity])
    is_elective = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'courses'
        ordering = ['course_code']

    def __str__(self):
        return f"{self.course_code} - {self.course_name}"


class CourseAllocation(models.Model):
    """Course allocation model - links Course to Faculty."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='allocations')
    faculty = models.ForeignKey(
        'users.Faculty', on_delete=models.CASCADE, related_name='course_allocations'
    )
    academic_year = models.CharField(max_length=20)
    semester = models.CharField(max_length=10, choices=SEMESTER_CHOICES)
    year = models.IntegerField(default=1)
    section = models.CharField(max_length=1, choices=SECTION_CHOICES, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    allocated_date = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'course_allocations'
        unique_together = ('course', 'faculty', 'academic_year', 'semester', 'section')
        ordering = ['-academic_year', 'course__course_code']

    def __str__(self):
        return f"{self.course.course_code} - {self.faculty.user.full_name} ({self.academic_year} {self.semester})"


class Enrollment(models.Model):
    """Student enrollment model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        'users.Student', on_delete=models.CASCADE, related_name='enrollments'
    )
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='enrollments')
    course_allocation = models.ForeignKey(
        CourseAllocation, on_delete=models.CASCADE, related_name='enrollments'
    )
    academic_year = models.CharField(max_length=20)
    semester = models.CharField(max_length=10, choices=SEMESTER_CHOICES)
    enrollment_date = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=15, choices=ENROLLMENT_STATUS_CHOICES, default='Enrolled')
    grade = models.CharField(max_length=5, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'enrollments'
        unique_together = ('student', 'course', 'academic_year', 'semester')
        ordering = ['-enrollment_date']

    def __str__(self):
        return f"{self.student.student_id} - {self.course.course_code} ({self.status})"
