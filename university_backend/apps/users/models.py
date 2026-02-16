"""
User models for the University Management System.
Custom User model + Student, Faculty, Admin profiles.
"""
import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from utils.validators import (
    validate_phone_number, validate_student_id, validate_faculty_id,
    validate_admin_id, validate_year, validate_experience_years
)


class UserManager(BaseUserManager):
    """Custom user manager."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('user_type', 'admin')
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Base user model with email authentication."""

    USER_TYPE_CHOICES = (
        ('student', 'Student'),
        ('faculty', 'Faculty'),
        ('admin', 'Admin'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    user_type = models.CharField(max_length=10, choices=USER_TYPE_CHOICES)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    class Meta:
        db_table = 'users'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.email})"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def is_student(self):
        return self.user_type == 'student'

    @property
    def is_faculty(self):
        return self.user_type == 'faculty'

    @property
    def is_admin_user(self):
        return self.user_type == 'admin'


GENDER_CHOICES = (
    ('Male', 'Male'),
    ('Female', 'Female'),
    ('Other', 'Other'),
)

SECTION_CHOICES = (
    ('A', 'A'),
    ('B', 'B'),
    ('C', 'C'),
    ('D', 'D'),
)


class Student(models.Model):
    """Student profile model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    student_id = models.CharField(
        max_length=20, unique=True, validators=[validate_student_id]
    )
    phone_number = models.CharField(max_length=15, validators=[validate_phone_number])
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    profile_picture = models.ImageField(upload_to='profile_pictures/students/', blank=True, null=True)
    department = models.ForeignKey(
        'departments.Department', on_delete=models.CASCADE, related_name='students'
    )
    year = models.IntegerField(validators=[validate_year])
    section = models.CharField(max_length=1, choices=SECTION_CHOICES)
    enrollment_date = models.DateField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'students'
        ordering = ['student_id']

    def __str__(self):
        return f"{self.student_id} - {self.user.full_name}"


QUALIFICATION_CHOICES = (
    ('PhD', 'PhD'),
    ('M.Tech', 'M.Tech'),
    ('M.Sc', 'M.Sc'),
    ('MBA', 'MBA'),
    ('M.Phil', 'M.Phil'),
    ('Other', 'Other'),
)


class Faculty(models.Model):
    """Faculty profile model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='faculty_profile')
    faculty_id = models.CharField(
        max_length=20, unique=True, validators=[validate_faculty_id]
    )
    phone_number = models.CharField(max_length=15, validators=[validate_phone_number])
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    profile_picture = models.ImageField(upload_to='profile_pictures/faculty/', blank=True, null=True)
    department = models.ForeignKey(
        'departments.Department', on_delete=models.CASCADE, related_name='faculty_members'
    )
    specialization = models.CharField(max_length=200)
    qualification = models.CharField(max_length=20, choices=QUALIFICATION_CHOICES)
    experience_years = models.IntegerField(validators=[validate_experience_years])
    joining_date = models.DateField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'faculty'
        verbose_name_plural = 'Faculty'
        ordering = ['faculty_id']

    def __str__(self):
        return f"{self.faculty_id} - {self.user.full_name}"


ADMIN_ROLE_CHOICES = (
    ('Super Admin', 'Super Admin'),
    ('Department Admin', 'Department Admin'),
    ('Exam Controller', 'Exam Controller'),
)


class AdminProfile(models.Model):
    """Admin profile model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='admin_profile')
    admin_id = models.CharField(
        max_length=20, unique=True, validators=[validate_admin_id]
    )
    phone_number = models.CharField(max_length=15, validators=[validate_phone_number])
    role = models.CharField(max_length=20, choices=ADMIN_ROLE_CHOICES)
    department = models.ForeignKey(
        'departments.Department', on_delete=models.SET_NULL,
        related_name='admins', blank=True, null=True
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'admin_profiles'
        ordering = ['admin_id']

    def __str__(self):
        return f"{self.admin_id} - {self.user.full_name} ({self.role})"
