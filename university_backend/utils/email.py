"""
Email utility functions for the University Management System.
Uses HTML templates from templates/emails/ for rich email formatting.
"""
from django.core.mail import send_mail, send_mass_mail
from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


def _render_html(template_name, context):
    """Render an HTML email template with common context."""
    context.setdefault('year', datetime.now().year)
    return render_to_string(f'emails/{template_name}', context)


def send_notification_email(recipient_email, subject, message, html_message=None):
    """Send a single notification email."""
    try:
        if not html_message:
            html_message = _render_html('base_email.html', {
                'title': subject,
                'recipient_name': 'User',
                'message': message,
            })
        send_mail(
            subject=subject,
            message=strip_tags(html_message) if html_message else message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient_email],
            html_message=html_message,
            fail_silently=False,
        )
        logger.info(f"Email sent to {recipient_email}: {subject}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {recipient_email}: {str(e)}")
        return False


def send_bulk_email(recipient_emails, subject, message):
    """Send bulk emails to multiple recipients."""
    try:
        messages = [
            (subject, message, settings.DEFAULT_FROM_EMAIL, [email])
            for email in recipient_emails
        ]
        send_mass_mail(messages, fail_silently=False)
        logger.info(f"Bulk email sent to {len(recipient_emails)} recipients")
        return True
    except Exception as e:
        logger.error(f"Failed to send bulk email: {str(e)}")
        return False


def send_attendance_warning_email(student_email, student_name, course_name, percentage,
                                   course_code='', attended=0, total_classes=0):
    """Send attendance warning email to a student with HTML template."""
    subject = f"Low Attendance Warning - {course_name}"
    html_message = _render_html('attendance_warning.html', {
        'student_name': student_name,
        'course_name': course_name,
        'course_code': course_code,
        'percentage': f"{percentage:.1f}",
        'attended': attended,
        'total_classes': total_classes,
    })
    return send_notification_email(student_email, subject, '', html_message=html_message)


def send_exam_notification_email(recipient_email, student_name, exam_details):
    """Send exam notification email with HTML template."""
    subject = f"Exam Notification - {exam_details['exam_name']}"
    html_message = _render_html('exam_notification.html', {
        'student_name': student_name,
        'course_name': exam_details.get('course_name', ''),
        'course_code': exam_details.get('course_code', ''),
        'exam_type': exam_details.get('exam_type', 'Exam'),
        'exam_date': exam_details.get('exam_date', ''),
        'start_time': exam_details.get('start_time', ''),
        'end_time': exam_details.get('end_time', ''),
        'duration': exam_details.get('duration', ''),
        'room': exam_details.get('room', ''),
        'total_marks': exam_details.get('total_marks', ''),
    })
    return send_notification_email(recipient_email, subject, '', html_message=html_message)


def send_timetable_ready_email(admin_email, admin_name, academic_year, semester,
                                total_slots=0, courses_scheduled=0, conflicts=None):
    """Send notification that timetable generation is complete with HTML template."""
    subject = f"Timetable Generated - {academic_year} {semester}"
    html_message = _render_html('timetable_ready.html', {
        'admin_name': admin_name,
        'academic_year': academic_year,
        'semester': semester,
        'total_slots': total_slots,
        'courses_scheduled': courses_scheduled,
        'conflicts': conflicts or 'None',
    })
    return send_notification_email(admin_email, subject, '', html_message=html_message)


def send_weekly_report_email(student_email, student_name, week_ending, courses, overall_percentage):
    """Send weekly attendance report email with HTML template."""
    subject = f"Weekly Attendance Report - {week_ending}"
    html_message = _render_html('weekly_attendance_report.html', {
        'student_name': student_name,
        'week_ending': week_ending,
        'courses': courses,
        'overall_percentage': f"{overall_percentage:.1f}",
    })
    return send_notification_email(student_email, subject, '', html_message=html_message)
