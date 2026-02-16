"""
Authentication serializers.
"""
from rest_framework import serializers
from django.contrib.auth import authenticate
from apps.users.models import User, Student, Faculty, AdminProfile


class LoginSerializer(serializers.Serializer):
    """Login serializer."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(email=data['email'], password=data['password'])
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if not user.is_active:
            raise serializers.ValidationError('Account is deactivated.')
        data['user'] = user
        return data


class RegisterStudentSerializer(serializers.Serializer):
    """Student registration serializer."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    student_id = serializers.CharField(max_length=20)
    phone_number = serializers.CharField(max_length=15)
    date_of_birth = serializers.DateField()
    gender = serializers.ChoiceField(choices=['Male', 'Female', 'Other'])
    department_id = serializers.UUIDField()
    year = serializers.IntegerField(min_value=1, max_value=4)
    section = serializers.ChoiceField(choices=['A', 'B', 'C', 'D'])
    enrollment_date = serializers.DateField()

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def validate_student_id(self, value):
        if Student.objects.filter(student_id=value).exists():
            raise serializers.ValidationError('Student ID already exists.')
        return value


class RegisterFacultySerializer(serializers.Serializer):
    """Faculty registration serializer."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    faculty_id = serializers.CharField(max_length=20)
    phone_number = serializers.CharField(max_length=15)
    date_of_birth = serializers.DateField()
    gender = serializers.ChoiceField(choices=['Male', 'Female', 'Other'])
    department_id = serializers.UUIDField()
    specialization = serializers.CharField(max_length=200)
    qualification = serializers.ChoiceField(
        choices=['PhD', 'M.Tech', 'M.Sc', 'MBA', 'M.Phil', 'Other']
    )
    experience_years = serializers.IntegerField(min_value=0, max_value=50)
    joining_date = serializers.DateField()

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def validate_faculty_id(self, value):
        if Faculty.objects.filter(faculty_id=value).exists():
            raise serializers.ValidationError('Faculty ID already exists.')
        return value


class RegisterAdminSerializer(serializers.Serializer):
    """Admin registration serializer."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    admin_id = serializers.CharField(max_length=20)
    phone_number = serializers.CharField(max_length=15)
    role = serializers.ChoiceField(
        choices=['Super Admin', 'Department Admin', 'Exam Controller']
    )
    department_id = serializers.UUIDField(required=False, allow_null=True)

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def validate_admin_id(self, value):
        if AdminProfile.objects.filter(admin_id=value).exists():
            raise serializers.ValidationError('Admin ID already exists.')
        return value


class ChangePasswordSerializer(serializers.Serializer):
    """Change password serializer."""
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError('New passwords do not match.')
        return data


class ForgotPasswordSerializer(serializers.Serializer):
    """Forgot password serializer."""
    email = serializers.EmailField()

    def validate_email(self, value):
        if not User.objects.filter(email=value).exists():
            raise serializers.ValidationError('No account found with this email.')
        return value


class ResetPasswordSerializer(serializers.Serializer):
    """Reset password serializer."""
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError('Passwords do not match.')
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for authenticated user's profile."""

    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'user_type', 'is_active', 'created_at']
        read_only_fields = fields
