"""
Notification Celery tasks.
"""
from celery import shared_task
import logging

logger = logging.getLogger(__name__)


@shared_task(name='apps.notifications.tasks.send_email_notification')
def send_email_notification(recipient_email, subject, message):
    """Send a single email notification."""
    from utils.email import send_notification_email
    result = send_notification_email(recipient_email, subject, message)
    return {'success': result, 'email': recipient_email}


@shared_task(name='apps.notifications.tasks.send_bulk_notifications')
def send_bulk_notifications(notification_id):
    """Send a notification to all recipients."""
    from apps.notifications.models import Notification
    from apps.users.models import Student, Faculty, AdminProfile
    from utils.email import send_notification_email
    from django.utils import timezone

    try:
        notification = Notification.objects.get(id=notification_id)
    except Notification.DoesNotExist:
        logger.error(f"Notification {notification_id} not found")
        return

    recipients = []

    if notification.recipient_id:
        # Specific recipient
        if notification.recipient_type == 'Student':
            try:
                student = Student.objects.get(id=notification.recipient_id)
                recipients.append(student.user.email)
            except Student.DoesNotExist:
                pass
        elif notification.recipient_type == 'Faculty':
            try:
                faculty = Faculty.objects.get(id=notification.recipient_id)
                recipients.append(faculty.user.email)
            except Faculty.DoesNotExist:
                pass
        elif notification.recipient_type == 'Admin':
            try:
                admin = AdminProfile.objects.get(id=notification.recipient_id)
                recipients.append(admin.user.email)
            except AdminProfile.DoesNotExist:
                pass
    else:
        # All recipients of the type
        if notification.recipient_type in ('Student', 'All'):
            for student in Student.objects.filter(is_active=True).select_related('user'):
                recipients.append(student.user.email)
        if notification.recipient_type in ('Faculty', 'All'):
            for faculty in Faculty.objects.filter(is_active=True).select_related('user'):
                recipients.append(faculty.user.email)
        if notification.recipient_type in ('Admin', 'All'):
            for admin in AdminProfile.objects.filter(is_active=True).select_related('user'):
                recipients.append(admin.user.email)

    sent_count = 0
    for email in recipients:
        success = send_notification_email(email, notification.title, notification.message)
        if success:
            sent_count += 1

    notification.sent_at = timezone.now()
    notification.save(update_fields=['sent_at', 'updated_at'])

    logger.info(f"Notification {notification_id} sent to {sent_count}/{len(recipients)} recipients")
    return {'sent': sent_count, 'total': len(recipients)}


@shared_task(name='apps.notifications.tasks.cleanup_old_notifications')
def cleanup_old_notifications():
    """Delete notifications older than 6 months."""
    from apps.notifications.models import Notification
    from django.utils import timezone
    from datetime import timedelta

    cutoff = timezone.now() - timedelta(days=180)
    deleted_count, _ = Notification.objects.filter(
        created_at__lt=cutoff, is_read=True
    ).delete()

    logger.info(f"Cleaned up {deleted_count} old notifications")
    return {'deleted': deleted_count}
