"""
Custom permission classes for the University Management System.
"""
from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Admin can access everything."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.user_type == 'admin'
        )


class IsFaculty(BasePermission):
    """Only faculty can access."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.user_type == 'faculty'
        )


class IsStudent(BasePermission):
    """Only students can access."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.user_type == 'student'
        )


class IsAdminOrFaculty(BasePermission):
    """Admin or Faculty can access."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.user_type in ('admin', 'faculty')
        )


class IsAdminOrReadOnly(BasePermission):
    """Admin can write, others can read."""
    def has_permission(self, request, view):
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return request.user and request.user.is_authenticated
        return (
            request.user and
            request.user.is_authenticated and
            request.user.user_type == 'admin'
        )


class IsStudentOwner(BasePermission):
    """Student can only access their own data."""
    def has_object_permission(self, request, view, obj):
        if request.user.user_type == 'admin':
            return True
        if hasattr(obj, 'user'):
            return request.user == obj.user
        if hasattr(obj, 'student'):
            return request.user == obj.student.user
        return False


class IsFacultyOfCourse(BasePermission):
    """Faculty can only access courses they teach."""
    def has_object_permission(self, request, view, obj):
        if request.user.user_type == 'admin':
            return True
        if request.user.user_type == 'faculty':
            try:
                faculty = request.user.faculty_profile
                if hasattr(obj, 'faculty'):
                    return obj.faculty == faculty
                if hasattr(obj, 'course_allocation'):
                    return obj.course_allocation.faculty == faculty
                if hasattr(obj, 'marked_by'):
                    return obj.marked_by == faculty
            except Exception:
                return False
        return False


class IsOwnerOrAdmin(BasePermission):
    """Object owner or admin can access."""
    def has_object_permission(self, request, view, obj):
        if request.user.user_type == 'admin':
            return True
        if hasattr(obj, 'user'):
            return request.user == obj.user
        return False
