"""
Custom validators for the University Management System.
"""
import re
from django.core.exceptions import ValidationError
from django.utils import timezone


def validate_phone_number(value):
    """Validate phone number (10-15 digits)."""
    if not re.match(r'^\+?[\d]{10,15}$', value):
        raise ValidationError(
            'Phone number must be 10-15 digits. Can optionally start with "+".'
        )


def validate_student_id(value):
    """Validate student ID format: STU + YEAR + NUMBER."""
    if not re.match(r'^STU\d{7}$', value):
        raise ValidationError(
            'Student ID must follow format STU{YEAR}{NUMBER}, e.g., STU2024001'
        )


def validate_faculty_id(value):
    """Validate faculty ID format: FAC + YEAR + NUMBER."""
    if not re.match(r'^FAC\d{7}$', value):
        raise ValidationError(
            'Faculty ID must follow format FAC{YEAR}{NUMBER}, e.g., FAC2024001'
        )


def validate_admin_id(value):
    """Validate admin ID format: ADM + YEAR + NUMBER."""
    if not re.match(r'^ADM\d{7}$', value):
        raise ValidationError(
            'Admin ID must follow format ADM{YEAR}{NUMBER}, e.g., ADM2024001'
        )


def validate_year(value):
    """Validate academic year (1-4)."""
    if not 1 <= value <= 4:
        raise ValidationError('Year must be between 1 and 4.')


def validate_semester(value):
    """Validate semester (1-8)."""
    if not 1 <= value <= 8:
        raise ValidationError('Semester must be between 1 and 8.')


def validate_credits(value):
    """Validate course credits (1-6)."""
    if not 1 <= value <= 6:
        raise ValidationError('Credits must be between 1 and 6.')


def validate_max_capacity(value):
    """Validate max capacity (20-100)."""
    if not 20 <= value <= 100:
        raise ValidationError('Max capacity must be between 20 and 100.')


def validate_experience_years(value):
    """Validate experience years (0-50)."""
    if not 0 <= value <= 50:
        raise ValidationError('Experience years must be between 0 and 50.')


def validate_not_future_date(value):
    """Validate that a date is not in the future."""
    if value > timezone.now().date():
        raise ValidationError('Date cannot be in the future.')


def validate_future_date(value):
    """Validate that a date is in the future."""
    if value <= timezone.now().date():
        raise ValidationError('Date must be in the future.')


def validate_duration_minutes(value):
    """Validate exam duration (30-300 minutes)."""
    if not 30 <= value <= 300:
        raise ValidationError('Duration must be between 30 and 300 minutes.')


def validate_working_hours(value):
    """Validate that time is within working hours (8 AM - 6 PM)."""
    from datetime import time
    if value < time(8, 0) or value > time(18, 0):
        raise ValidationError('Time must be within working hours (8:00 AM - 6:00 PM).')


def validate_file_size(value):
    """Validate file upload size."""
    from django.conf import settings
    max_size = getattr(settings, 'MAX_UPLOAD_SIZE', 5242880)
    if value.size > max_size:
        raise ValidationError(
            f'File size must not exceed {max_size // (1024 * 1024)}MB.'
        )
