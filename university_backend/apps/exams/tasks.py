"""
Exam Celery tasks.
"""
from celery import shared_task
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, name='apps.exams.tasks.generate_exam_schedule_task')
def generate_exam_schedule_task(self, academic_year, semester, exam_type, start_date, end_date, time_slots=None):
    """Background task to generate exam schedule."""
    from .algorithms import generate_exam_schedule
    from apps.notifications.models import Notification
    from datetime import datetime

    logger.info(f"Starting exam schedule generation: {academic_year} {semester} {exam_type}")

    try:
        start = datetime.strptime(start_date, '%Y-%m-%d').date()
        end = datetime.strptime(end_date, '%Y-%m-%d').date()

        result = generate_exam_schedule(
            academic_year, semester, exam_type, start, end, time_slots
        )

        Notification.objects.create(
            recipient_type='Admin',
            title=f'Exam Schedule {"Generated" if result["success"] else "Partially Generated"}',
            message=(
                f'{exam_type} schedule for {academic_year} {semester}: '
                f'{result["exams_scheduled"]} exams scheduled. '
                f'{"No issues." if not result["conflicts"] else f"{len(result["conflicts"])} issues found."}'
            ),
            notification_type='Exam',
            priority='High' if result['conflicts'] else 'Medium',
            sent_via='In-App',
        )

        logger.info(f"Exam schedule generation completed: {result['exams_scheduled']} exams")
        return result

    except Exception as e:
        logger.error(f"Exam schedule generation failed: {str(e)}")
        Notification.objects.create(
            recipient_type='Admin',
            title='Exam Schedule Generation Failed',
            message=f'Error: {str(e)}',
            notification_type='Exam',
            priority='High',
            sent_via='In-App',
        )
        raise


@shared_task(name='apps.exams.tasks.send_exam_notifications')
def send_exam_notifications(exam_id, days_before=7):
    """Send exam notification emails to students."""
    from .models import Exam
    from apps.courses.models import Enrollment
    from apps.notifications.models import Notification
    from utils.email import send_exam_notification_email

    try:
        exam = Exam.objects.select_related('course', 'room').get(id=exam_id)
    except Exam.DoesNotExist:
        logger.error(f"Exam {exam_id} not found")
        return

    enrollments = Enrollment.objects.filter(
        course=exam.course, status='Enrolled', is_active=True
    ).select_related('student__user')

    sent_count = 0
    for enrollment in enrollments:
        student = enrollment.student
        exam_details = {
            'exam_name': exam.exam_name,
            'course_name': exam.course.course_name,
            'exam_date': str(exam.exam_date),
            'start_time': str(exam.start_time),
            'end_time': str(exam.end_time),
            'room': exam.room.room_number,
        }
        send_exam_notification_email(
            student.user.email, student.user.full_name, exam_details
        )

        Notification.objects.create(
            recipient_type='Student',
            recipient_id=student.id,
            title=f'Upcoming Exam: {exam.exam_name}',
            message=(
                f'{exam.course.course_name} {exam.exam_type} on {exam.exam_date} '
                f'at {exam.start_time} in Room {exam.room.room_number}.'
            ),
            notification_type='Exam',
            priority='High',
            sent_via='All',
        )
        sent_count += 1

    logger.info(f"Exam notifications sent to {sent_count} students for exam {exam_id}")
    return {'sent': sent_count}


@shared_task(name='apps.exams.tasks.send_exam_reminders')
def send_exam_reminders():
    """Send exam reminders for exams happening tomorrow."""
    from .models import Exam
    from datetime import date, timedelta

    tomorrow = date.today() + timedelta(days=1)
    exams = Exam.objects.filter(exam_date=tomorrow, is_active=True)

    for exam in exams:
        send_exam_notifications.delay(str(exam.id), days_before=1)

    logger.info(f"Queued reminders for {exams.count()} exams tomorrow")
    return {'exams': exams.count()}


@shared_task(name='apps.exams.tasks.generate_exam_pdf_task')
def generate_exam_pdf_task(academic_year, semester, exam_type):
    """Generate exam schedule PDF."""
    from .models import Exam
    from utils.pdf_generator import generate_exam_schedule_pdf
    import os
    from django.conf import settings

    exams = Exam.objects.filter(
        academic_year=academic_year, semester=semester,
        exam_type=exam_type, is_active=True
    ).select_related('course', 'room').order_by('exam_date', 'start_time')

    exam_data = []
    for exam in exams:
        exam_data.append({
            'date': str(exam.exam_date),
            'start_time': str(exam.start_time),
            'end_time': str(exam.end_time),
            'course_code': exam.course.course_code,
            'course_name': exam.course.course_name,
            'room': exam.room.room_number,
            'duration': exam.duration_minutes,
        })

    buffer = generate_exam_schedule_pdf(exam_data, academic_year, semester, exam_type)

    reports_dir = os.path.join(settings.MEDIA_ROOT, 'reports')
    os.makedirs(reports_dir, exist_ok=True)
    filename = f"exam_schedule_{academic_year}_{semester}_{exam_type}.pdf"
    filepath = os.path.join(reports_dir, filename)

    with open(filepath, 'wb') as f:
        f.write(buffer.getvalue())

    return f"/media/reports/{filename}"
