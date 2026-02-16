"""
Timetable Celery tasks.
"""
from celery import shared_task
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, name='apps.timetable.tasks.generate_timetable_task')
def generate_timetable_task(self, academic_year, semester, time_slots=None, working_days=None):
    """
    Background task to generate a timetable.
    """
    from .algorithms import generate_timetable
    from apps.notifications.models import Notification

    logger.info(f"Starting timetable generation for {academic_year} {semester}")

    try:
        result = generate_timetable(academic_year, semester, time_slots, working_days)

        # Create notification for admin
        Notification.objects.create(
            recipient_type='Admin',
            title=f'Timetable Generation {"Completed" if result["success"] else "Partially Completed"}',
            message=(
                f'Timetable for {academic_year} {semester}: '
                f'{result["total_slots_created"]} slots created, '
                f'{result["courses_scheduled"]} courses scheduled. '
                f'{"No conflicts." if not result["conflicts"] else f"{len(result["conflicts"])} conflicts found."}'
            ),
            notification_type='Timetable',
            priority='High' if result['conflicts'] else 'Medium',
            sent_via='In-App',
        )

        logger.info(f"Timetable generation completed: {result['total_slots_created']} slots")
        return result

    except Exception as e:
        logger.error(f"Timetable generation failed: {str(e)}")
        Notification.objects.create(
            recipient_type='Admin',
            title='Timetable Generation Failed',
            message=f'Error generating timetable for {academic_year} {semester}: {str(e)}',
            notification_type='Timetable',
            priority='High',
            sent_via='In-App',
        )
        raise


@shared_task(name='apps.timetable.tasks.generate_timetable_pdf_task')
def generate_timetable_pdf_task(academic_year, semester, filter_type=None, filter_id=None):
    """
    Generate a timetable PDF.
    """
    from .models import Timetable
    from utils.pdf_generator import generate_timetable_pdf
    import os
    from django.conf import settings

    qs = Timetable.objects.filter(
        academic_year=academic_year, semester=semester, is_active=True
    ).select_related('course_allocation__course', 'course_allocation__faculty__user', 'room')

    if filter_type == 'student':
        from apps.courses.models import Enrollment
        enrollments = Enrollment.objects.filter(student_id=filter_id, status='Enrolled')
        allocation_ids = enrollments.values_list('course_allocation_id', flat=True)
        qs = qs.filter(course_allocation_id__in=allocation_ids)
    elif filter_type == 'faculty':
        qs = qs.filter(course_allocation__faculty_id=filter_id)
    elif filter_type == 'room':
        qs = qs.filter(room_id=filter_id)

    timetable_data = []
    for entry in qs:
        timetable_data.append({
            'day': entry.day_of_week,
            'start_time': entry.start_time.strftime('%H:%M'),
            'end_time': entry.end_time.strftime('%H:%M'),
            'course_code': entry.course_allocation.course.course_code,
            'room': entry.room.room_number,
            'faculty': entry.course_allocation.faculty.user.full_name,
        })

    title = f"Timetable - {academic_year} {semester}"
    buffer = generate_timetable_pdf(timetable_data, academic_year, semester, title)

    # Save to media
    reports_dir = os.path.join(settings.MEDIA_ROOT, 'reports')
    os.makedirs(reports_dir, exist_ok=True)
    filename = f"timetable_{academic_year}_{semester}.pdf"
    filepath = os.path.join(reports_dir, filename)

    with open(filepath, 'wb') as f:
        f.write(buffer.getvalue())

    return f"/media/reports/{filename}"
