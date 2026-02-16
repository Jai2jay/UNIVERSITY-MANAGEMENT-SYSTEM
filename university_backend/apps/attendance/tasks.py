"""
Attendance Celery tasks.
"""
from celery import shared_task
import logging

logger = logging.getLogger(__name__)


@shared_task(name='apps.attendance.tasks.send_attendance_reminders')
def send_attendance_reminders():
    """Send daily attendance reminder emails to faculty."""
    from apps.users.models import Faculty
    from apps.courses.models import CourseAllocation
    from apps.timetable.models import Timetable
    from utils.email import send_notification_email
    from datetime import date

    today = date.today()
    day_name = today.strftime('%A')

    # Get all timetable entries for today
    today_slots = Timetable.objects.filter(
        day_of_week=day_name, is_active=True
    ).select_related('course_allocation__faculty__user', 'course_allocation__course')

    # Group by faculty
    faculty_classes = {}
    for slot in today_slots:
        fac = slot.course_allocation.faculty
        if fac.id not in faculty_classes:
            faculty_classes[fac.id] = {
                'faculty': fac,
                'classes': [],
            }
        faculty_classes[fac.id]['classes'].append(
            f"{slot.course_allocation.course.course_code} ({slot.start_time}-{slot.end_time})"
        )

    sent_count = 0
    for fac_data in faculty_classes.values():
        fac = fac_data['faculty']
        classes_list = '\n'.join(fac_data['classes'])
        message = (
            f"Dear {fac.user.full_name},\n\n"
            f"Reminder: Please mark attendance for today's classes:\n\n"
            f"{classes_list}\n\n"
            f"Regards,\nUniversity Management System"
        )
        send_notification_email(
            fac.user.email,
            'Daily Attendance Reminder',
            message
        )
        sent_count += 1

    logger.info(f"Sent attendance reminders to {sent_count} faculty members")
    return {'sent': sent_count}


@shared_task(name='apps.attendance.tasks.send_weekly_attendance_reports')
def send_weekly_attendance_reports():
    """Send weekly attendance reports to students."""
    from apps.users.models import Student
    from apps.courses.models import Enrollment
    from apps.attendance.models import Attendance
    from utils.email import send_notification_email

    students = Student.objects.filter(is_active=True).select_related('user')
    sent_count = 0

    for student in students:
        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        ).select_related('course_allocation__course')

        if not enrollments.exists():
            continue

        report_lines = []
        for enrollment in enrollments:
            allocation = enrollment.course_allocation
            total = Attendance.objects.filter(
                student=student, course_allocation=allocation
            ).count()
            attended = Attendance.objects.filter(
                student=student, course_allocation=allocation,
                status__in=['Present', 'Late']
            ).count()
            pct = (attended / total * 100) if total > 0 else 0
            status_str = '✅' if pct >= 75 else '⚠️'
            report_lines.append(
                f"{status_str} {allocation.course.course_code}: {attended}/{total} ({pct:.1f}%)"
            )

        if report_lines:
            message = (
                f"Dear {student.user.full_name},\n\n"
                f"Your weekly attendance report:\n\n"
                + '\n'.join(report_lines) +
                f"\n\nPlease maintain minimum 75% attendance.\n\n"
                f"Regards,\nUniversity Management System"
            )
            send_notification_email(
                student.user.email,
                'Weekly Attendance Report',
                message
            )
            sent_count += 1

    logger.info(f"Sent weekly reports to {sent_count} students")
    return {'sent': sent_count}


@shared_task(name='apps.attendance.tasks.check_low_attendance')
def check_low_attendance():
    """Check for students with <75% attendance and send alerts."""
    from apps.users.models import Student
    from apps.courses.models import Enrollment
    from apps.attendance.models import Attendance
    from apps.notifications.models import Notification
    from utils.email import send_attendance_warning_email

    students = Student.objects.filter(is_active=True).select_related('user', 'department')
    alert_count = 0

    for student in students:
        enrollments = Enrollment.objects.filter(
            student=student, status='Enrolled', is_active=True
        ).select_related('course_allocation__course')

        for enrollment in enrollments:
            allocation = enrollment.course_allocation
            total = Attendance.objects.filter(
                student=student, course_allocation=allocation
            ).count()

            if total < 5:  # Skip if too few records
                continue

            attended = Attendance.objects.filter(
                student=student, course_allocation=allocation,
                status__in=['Present', 'Late']
            ).count()
            pct = (attended / total * 100) if total > 0 else 100

            if pct < 75:
                # Send email
                send_attendance_warning_email(
                    student.user.email,
                    student.user.full_name,
                    allocation.course.course_name,
                    pct
                )

                # Create in-app notification
                Notification.objects.create(
                    recipient_type='Student',
                    recipient_id=student.id,
                    title='Low Attendance Alert',
                    message=(
                        f'Your attendance in {allocation.course.course_name} is '
                        f'{pct:.1f}%. Minimum required: 75%.'
                    ),
                    notification_type='Attendance',
                    priority='High',
                    sent_via='All',
                )
                alert_count += 1

    logger.info(f"Low attendance alerts sent: {alert_count}")
    return {'alerts': alert_count}
