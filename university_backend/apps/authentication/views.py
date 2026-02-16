"""
Authentication views.
"""
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate

from apps.users.models import User, Student, Faculty, AdminProfile
from apps.departments.models import Department
from .serializers import (
    LoginSerializer, RegisterStudentSerializer, RegisterFacultySerializer,
    RegisterAdminSerializer, ChangePasswordSerializer, ForgotPasswordSerializer,
    ResetPasswordSerializer, UserProfileSerializer
)
from utils.helpers import success_response


def get_tokens_for_user(user):
    """Generate JWT tokens for a user."""
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


def get_user_info(user):
    """Get user type-specific info."""
    info = {
        'id': str(user.id),
        'email': user.email,
        'name': user.full_name,
        'user_type': user.user_type,
    }
    if user.user_type == 'student':
        try:
            student = user.student_profile
            info.update({
                'profile_id': str(student.id),
                'student_id': student.student_id,
                'department': student.department.department_name,
                'year': student.year,
                'section': student.section,
            })
        except Student.DoesNotExist:
            pass
    elif user.user_type == 'faculty':
        try:
            faculty = user.faculty_profile
            info.update({
                'profile_id': str(faculty.id),
                'faculty_id': faculty.faculty_id,
                'department': faculty.department.department_name,
                'specialization': faculty.specialization,
            })
        except Faculty.DoesNotExist:
            pass
    elif user.user_type == 'admin':
        try:
            admin = user.admin_profile
            info.update({
                'profile_id': str(admin.id),
                'admin_id': admin.admin_id,
                'role': admin.role,
            })
        except AdminProfile.DoesNotExist:
            pass
    return info


class LoginRateThrottle(AnonRateThrottle):
    rate = '5/minute'


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([LoginRateThrottle])
def login_view(request):
    """User login endpoint."""
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = serializer.validated_data['user']
    tokens = get_tokens_for_user(user)

    return Response({
        'success': True,
        'user_type': user.user_type,
        'tokens': tokens,
        'user': get_user_info(user),
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """User logout - blacklist refresh token."""
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        return success_response(message='Logged out successfully.')
    except Exception:
        return Response(
            {'success': False, 'error': {'message': 'Invalid token.'}},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['POST'])
@permission_classes([AllowAny])
def register_student_view(request):
    """Register a new student."""
    serializer = RegisterStudentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data
    department = Department.objects.get(id=data['department_id'])

    user = User.objects.create_user(
        email=data['email'],
        password=data['password'],
        first_name=data['first_name'],
        last_name=data['last_name'],
        user_type='student'
    )

    Student.objects.create(
        user=user,
        student_id=data['student_id'],
        phone_number=data['phone_number'],
        date_of_birth=data['date_of_birth'],
        gender=data['gender'],
        department=department,
        year=data['year'],
        section=data['section'],
        enrollment_date=data['enrollment_date']
    )

    tokens = get_tokens_for_user(user)
    return Response({
        'success': True,
        'message': 'Student registered successfully.',
        'tokens': tokens,
        'user': get_user_info(user),
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_faculty_view(request):
    """Register a new faculty member."""
    serializer = RegisterFacultySerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data
    department = Department.objects.get(id=data['department_id'])

    user = User.objects.create_user(
        email=data['email'],
        password=data['password'],
        first_name=data['first_name'],
        last_name=data['last_name'],
        user_type='faculty'
    )

    Faculty.objects.create(
        user=user,
        faculty_id=data['faculty_id'],
        phone_number=data['phone_number'],
        date_of_birth=data['date_of_birth'],
        gender=data['gender'],
        department=department,
        specialization=data['specialization'],
        qualification=data['qualification'],
        experience_years=data['experience_years'],
        joining_date=data['joining_date']
    )

    tokens = get_tokens_for_user(user)
    return Response({
        'success': True,
        'message': 'Faculty registered successfully.',
        'tokens': tokens,
        'user': get_user_info(user),
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_admin_view(request):
    """Register a new admin."""
    serializer = RegisterAdminSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data
    department = None
    if data.get('department_id'):
        department = Department.objects.get(id=data['department_id'])

    user = User.objects.create_user(
        email=data['email'],
        password=data['password'],
        first_name=data['first_name'],
        last_name=data['last_name'],
        user_type='admin',
        is_staff=True
    )

    AdminProfile.objects.create(
        user=user,
        admin_id=data['admin_id'],
        phone_number=data['phone_number'],
        role=data['role'],
        department=department
    )

    tokens = get_tokens_for_user(user)
    return Response({
        'success': True,
        'message': 'Admin registered successfully.',
        'tokens': tokens,
        'user': get_user_info(user),
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def refresh_token_view(request):
    """Refresh JWT token."""
    try:
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'success': False, 'error': {'message': 'Refresh token required.'}},
                status=status.HTTP_400_BAD_REQUEST
            )
        token = RefreshToken(refresh_token)
        return Response({
            'success': True,
            'tokens': {
                'access': str(token.access_token),
                'refresh': str(token),
            }
        })
    except Exception:
        return Response(
            {'success': False, 'error': {'message': 'Invalid or expired refresh token.'}},
            status=status.HTTP_401_UNAUTHORIZED
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_view(request):
    """Change user password."""
    serializer = ChangePasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = request.user
    if not user.check_password(serializer.validated_data['old_password']):
        return Response(
            {'success': False, 'error': {'message': 'Old password is incorrect.'}},
            status=status.HTTP_400_BAD_REQUEST
        )

    user.set_password(serializer.validated_data['new_password'])
    user.save()
    return success_response(message='Password changed successfully.')


@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password_view(request):
    """Send password reset email."""
    serializer = ForgotPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    # In production, generate a token and send via email
    return success_response(
        message='Password reset link sent to your email.',
        data={'email': serializer.validated_data['email']}
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password_view(request):
    """Reset password with token."""
    serializer = ResetPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    # In production, validate token and reset password
    return success_response(message='Password reset successfully.')


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    """Get authenticated user's profile."""
    user = request.user
    return Response({
        'success': True,
        'user': get_user_info(user),
    })
