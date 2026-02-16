"""
Custom helper utilities for the University Management System.
"""
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
import uuid


def custom_exception_handler(exc, context):
    """Custom exception handler that wraps errors in a standard format."""
    response = exception_handler(exc, context)

    if response is not None:
        custom_response = {
            'success': False,
            'error': {
                'code': _get_error_code(response.status_code),
                'message': _get_error_message(response.status_code),
                'details': response.data,
            }
        }
        response.data = custom_response

    return response


def _get_error_code(status_code):
    """Map HTTP status codes to error codes."""
    mapping = {
        400: 'VALIDATION_ERROR',
        401: 'AUTHENTICATION_ERROR',
        403: 'PERMISSION_DENIED',
        404: 'NOT_FOUND',
        405: 'METHOD_NOT_ALLOWED',
        409: 'CONFLICT',
        429: 'RATE_LIMIT_EXCEEDED',
        500: 'INTERNAL_SERVER_ERROR',
    }
    return mapping.get(status_code, 'UNKNOWN_ERROR')


def _get_error_message(status_code):
    """Map HTTP status codes to error messages."""
    mapping = {
        400: 'Invalid input data',
        401: 'Authentication credentials were not provided or are invalid',
        403: 'You do not have permission to perform this action',
        404: 'The requested resource was not found',
        405: 'Method not allowed',
        409: 'Conflict with existing data',
        429: 'Too many requests',
        500: 'An internal server error occurred',
    }
    return mapping.get(status_code, 'An error occurred')


def success_response(data=None, message="Success", status_code=status.HTTP_200_OK):
    """Standard success response wrapper."""
    response_data = {
        'success': True,
        'message': message,
    }
    if data is not None:
        response_data['data'] = data
    return Response(response_data, status=status_code)


def generate_unique_id(prefix, model_class, field_name):
    """Generate a unique ID like STU2024001, FAC2024001, etc."""
    import datetime
    year = datetime.datetime.now().year
    last_record = model_class.objects.order_by(f'-{field_name}').first()

    if last_record:
        last_id = getattr(last_record, field_name)
        try:
            last_number = int(last_id[-3:])
            new_number = last_number + 1
        except (ValueError, IndexError):
            new_number = 1
    else:
        new_number = 1

    return f"{prefix}{year}{new_number:03d}"
