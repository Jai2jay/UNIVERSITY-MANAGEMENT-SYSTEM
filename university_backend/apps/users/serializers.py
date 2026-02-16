"""
User serializers for the University Management System.
"""
from rest_framework import serializers
from .models import User, Student, Faculty, AdminProfile


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'user_type', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class StudentListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    department_name = serializers.CharField(source='department.department_name', read_only=True)

    class Meta:
        model = Student
        fields = [
            'id', 'student_id', 'email', 'first_name', 'last_name',
            'phone_number', 'department', 'department_name', 'year',
            'section', 'is_active'
        ]


class StudentDetailSerializer(serializers.ModelSerializer):
    """Full serializer for detail views."""
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')
    department_name = serializers.CharField(source='department.department_name', read_only=True)
    department_code = serializers.CharField(source='department.department_code', read_only=True)

    class Meta:
        model = Student
        fields = [
            'id', 'student_id', 'email', 'first_name', 'last_name',
            'phone_number', 'date_of_birth', 'gender', 'profile_picture',
            'department', 'department_name', 'department_code',
            'year', 'section', 'enrollment_date', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        if user_data:
            user = instance.user
            for attr, value in user_data.items():
                setattr(user, attr, value)
            user.save()
        return super().update(instance, validated_data)


class StudentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating students."""
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)

    class Meta:
        model = Student
        fields = [
            'email', 'password', 'first_name', 'last_name',
            'student_id', 'phone_number', 'date_of_birth', 'gender',
            'department', 'year', 'section', 'enrollment_date',
            'profile_picture'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def create(self, validated_data):
        email = validated_data.pop('email')
        password = validated_data.pop('password')
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')

        user = User.objects.create_user(
            email=email, password=password,
            first_name=first_name, last_name=last_name,
            user_type='student'
        )
        student = Student.objects.create(user=user, **validated_data)
        return student


class FacultyListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    department_name = serializers.CharField(source='department.department_name', read_only=True)

    class Meta:
        model = Faculty
        fields = [
            'id', 'faculty_id', 'email', 'first_name', 'last_name',
            'phone_number', 'department', 'department_name',
            'specialization', 'qualification', 'is_active'
        ]


class FacultyDetailSerializer(serializers.ModelSerializer):
    """Full serializer for detail views."""
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')
    department_name = serializers.CharField(source='department.department_name', read_only=True)
    department_code = serializers.CharField(source='department.department_code', read_only=True)

    class Meta:
        model = Faculty
        fields = [
            'id', 'faculty_id', 'email', 'first_name', 'last_name',
            'phone_number', 'date_of_birth', 'gender', 'profile_picture',
            'department', 'department_name', 'department_code',
            'specialization', 'qualification', 'experience_years',
            'joining_date', 'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        if user_data:
            user = instance.user
            for attr, value in user_data.items():
                setattr(user, attr, value)
            user.save()
        return super().update(instance, validated_data)


class FacultyCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating faculty."""
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)

    class Meta:
        model = Faculty
        fields = [
            'email', 'password', 'first_name', 'last_name',
            'faculty_id', 'phone_number', 'date_of_birth', 'gender',
            'department', 'specialization', 'qualification',
            'experience_years', 'joining_date', 'profile_picture'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def create(self, validated_data):
        email = validated_data.pop('email')
        password = validated_data.pop('password')
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')

        user = User.objects.create_user(
            email=email, password=password,
            first_name=first_name, last_name=last_name,
            user_type='faculty'
        )
        faculty = Faculty.objects.create(user=user, **validated_data)
        return faculty


class AdminListSerializer(serializers.ModelSerializer):
    """Lightweight admin serializer."""
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    department_name = serializers.CharField(
        source='department.department_name', read_only=True, default=None
    )

    class Meta:
        model = AdminProfile
        fields = [
            'id', 'admin_id', 'email', 'first_name', 'last_name',
            'phone_number', 'role', 'department', 'department_name', 'is_active'
        ]


class AdminDetailSerializer(serializers.ModelSerializer):
    """Full admin serializer."""
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')
    department_name = serializers.CharField(
        source='department.department_name', read_only=True, default=None
    )

    class Meta:
        model = AdminProfile
        fields = [
            'id', 'admin_id', 'email', 'first_name', 'last_name',
            'phone_number', 'role', 'department', 'department_name',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        if user_data:
            user = instance.user
            for attr, value in user_data.items():
                setattr(user, attr, value)
            user.save()
        return super().update(instance, validated_data)


class AdminCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating admin."""
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)

    class Meta:
        model = AdminProfile
        fields = [
            'email', 'password', 'first_name', 'last_name',
            'admin_id', 'phone_number', 'role', 'department'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def create(self, validated_data):
        email = validated_data.pop('email')
        password = validated_data.pop('password')
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')

        user = User.objects.create_user(
            email=email, password=password,
            first_name=first_name, last_name=last_name,
            user_type='admin', is_staff=True
        )
        admin_profile = AdminProfile.objects.create(user=user, **validated_data)
        return admin_profile
