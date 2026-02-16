"""
Dashboard views - aggregated data endpoints.
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from datetime import date, timedelta

from apps.users.models import Student, Faculty, AdminProfile
from apps.departments.models import Department
from apps.courses.models import Course, CourseAllocation, Enrollment
from apps.timetable.models import Room, Timetable
from apps.attendance.models import Attendance
from apps.exams.models import Exam
from apps.notifications.models import Notification
from apps.authentication.permissions import IsAdmin


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def student_dashboard(request, student_id):
    """Student dashboard endpoint."""
    try:
        student = Student.objects.select_related('user', 'department').get(id=student_id)
    except Student.DoesNotExist:
        return Response({'success': False, 'error': {'message': 'Student not found.'}}, status=404)

    today = date.today()
    day_name = today.strftime('%A')

    # Student info - include first_name and department_name as frontend expects
    student_info = {
        'id': str(student.id),
        'student_id': student.student_id,
        'first_name': student.user.first_name,
        'name': student.user.full_name,
        'email': student.user.email,
        'department_name': student.department.department_name,
        'department': student.department.department_name,
        'year': student.year,
        'section': student.section,
        'profile_picture': student.profile_picture.url if student.profile_picture else None,
    }

    # Today's classes
    enrollments = Enrollment.objects.filter(
        student=student, status='Enrolled', is_active=True
    )
    allocation_ids = enrollments.values_list('course_allocation_id', flat=True)
    today_slots = Timetable.objects.filter(
        course_allocation_id__in=allocation_ids,
        day_of_week=day_name, is_active=True
    ).select_related(
        'course_allocation__course', 'course_allocation__faculty__user', 'room'
    ).order_by('start_time')

    today_classes = []
    for slot in today_slots:
        today_classes.append({
            'course_name': slot.course_allocation.course.course_name,
            'course_code': slot.course_allocation.course.course_code,
            'time': f"{slot.start_time.strftime('%H:%M')}-{slot.end_time.strftime('%H:%M')}",
            'room': slot.room.room_number,
            'faculty': slot.course_allocation.faculty.user.full_name,
            'type': slot.course_allocation.course.course_type,
        })

    # Attendance summary - flat array as frontend expects
    attendance_summary = []
    total_attended = 0
    total_classes_count = 0

    for enrollment in enrollments.select_related('course_allocation__course'):
        allocation = enrollment.course_allocation
        records = Attendance.objects.filter(student=student, course_allocation=allocation)
        total = records.count()
        attended = records.filter(status__in=['Present', 'Late']).count()
        pct = (attended / total * 100) if total > 0 else 0

        total_classes_count += total
        total_attended += attended

        attendance_summary.append({
            'course_name': allocation.course.course_name,
            'course_code': allocation.course.course_code,
            'total_classes': total,
            'attended': attended,
            'percentage': round(pct, 1),
            'status': 'Good' if pct >= 75 else 'Warning',
        })

    overall_attendance = round(
        (total_attended / total_classes_count * 100), 1
    ) if total_classes_count > 0 else 0

    # Enrolled courses count
    enrolled_courses = enrollments.count()

    # Upcoming exams
    course_ids = enrollments.values_list('course_id', flat=True)
    upcoming_exams_qs = Exam.objects.filter(
        course_id__in=course_ids, is_active=True, exam_date__gte=today
    ).select_related('course', 'room').order_by('exam_date')[:10]

    upcoming_exams = []
    for exam in upcoming_exams_qs:
        upcoming_exams.append({
            'course_name': exam.course.course_name,
            'exam_type': exam.exam_type,
            'date': str(exam.exam_date),
            'time': f"{exam.start_time.strftime('%H:%M')}-{exam.end_time.strftime('%H:%M')}",
            'room': exam.room.room_number,
            'days_remaining': (exam.exam_date - today).days,
        })

    # Notifications
    from django.db.models import Q
    notifications = Notification.objects.filter(
        Q(recipient_type__in=['Student', 'All']),
        Q(recipient_id=student.id) | Q(recipient_id__isnull=True)
    ).order_by('-created_at')[:10]

    notification_list = []
    for n in notifications:
        notification_list.append({
            'id': str(n.id),
            'title': n.title,
            'message': n.message,
            'type': n.notification_type,
            'priority': n.priority,
            'is_read': n.is_read,
            'created_at': n.created_at.isoformat(),
        })

    return Response({
        'student': student_info,
        'today_classes': today_classes,
        'overall_attendance': overall_attendance,
        'enrolled_courses': enrolled_courses,
        'attendance_summary': attendance_summary,
        'upcoming_exams': upcoming_exams,
        'notifications': notification_list,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def faculty_dashboard(request, faculty_id):
    """Faculty dashboard endpoint."""
    try:
        faculty = Faculty.objects.select_related('user', 'department').get(id=faculty_id)
    except Faculty.DoesNotExist:
        return Response({'success': False, 'error': {'message': 'Faculty not found.'}}, status=404)

    today = date.today()
    day_name = today.strftime('%A')

    faculty_info = {
        'id': str(faculty.id),
        'faculty_id': faculty.faculty_id,
        'first_name': faculty.user.first_name,
        'name': faculty.user.full_name,
        'email': faculty.user.email,
        'department_name': faculty.department.department_name,
        'department': faculty.department.department_name,
        'specialization': faculty.specialization,
    }

    # Today's classes
    allocations = CourseAllocation.objects.filter(faculty=faculty, is_active=True)
    today_slots = Timetable.objects.filter(
        course_allocation__in=allocations, day_of_week=day_name, is_active=True
    ).select_related('course_allocation__course', 'room').order_by('start_time')

    today_classes = []
    for slot in today_slots:
        today_classes.append({
            'course_name': slot.course_allocation.course.course_name,
            'course_code': slot.course_allocation.course.course_code,
            'time': f"{slot.start_time.strftime('%H:%M')}-{slot.end_time.strftime('%H:%M')}",
            'room': slot.room.room_number,
            'faculty': faculty.user.full_name,
            'type': slot.course_allocation.course.course_type,
        })

    # Courses teaching - count for frontend
    courses_teaching = allocations.count()
    total_students = 0
    for alloc in allocations:
        enrolled = Enrollment.objects.filter(
            course_allocation=alloc, status='Enrolled', is_active=True
        ).count()
        total_students += enrolled

    # Upcoming exam supervisions
    from apps.exams.models import ExamSupervision
    supervisions = ExamSupervision.objects.filter(
        faculty=faculty
    ).select_related('exam__course', 'exam__room')
    upcoming_exams = []
    for s in supervisions:
        if s.exam.exam_date >= today:
            upcoming_exams.append({
                'course_name': s.exam.course.course_name,
                'exam_type': s.exam.exam_type,
                'date': str(s.exam.exam_date),
                'time': f"{s.exam.start_time.strftime('%H:%M')}-{s.exam.end_time.strftime('%H:%M')}",
                'room': s.exam.room.room_number,
                'days_remaining': (s.exam.exam_date - today).days,
            })

    # Notifications
    from django.db.models import Q
    notifications = Notification.objects.filter(
        Q(recipient_type__in=['Faculty', 'All']),
        Q(recipient_id=faculty.id) | Q(recipient_id__isnull=True)
    ).order_by('-created_at')[:10]

    notification_list = [
        {
            'id': str(n.id),
            'title': n.title,
            'message': n.message,
            'type': n.notification_type,
            'priority': n.priority,
            'is_read': n.is_read,
            'created_at': n.created_at.isoformat(),
        }
        for n in notifications
    ]

    return Response({
        'faculty': faculty_info,
        'today_classes': today_classes,
        'courses_teaching': courses_teaching,
        'upcoming_exams': upcoming_exams,
        'total_students': total_students,
        'notifications': notification_list,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdmin])
def admin_dashboard(request):
    """Admin dashboard with system-wide statistics."""
    total_students = Student.objects.filter(is_active=True).count()
    total_faculty = Faculty.objects.filter(is_active=True).count()
    total_departments = Department.objects.filter(is_active=True).count()
    total_courses = Course.objects.filter(is_active=True).count()
    total_rooms = Room.objects.filter(is_available=True).count()

    stats = {
        'total_students': total_students,
        'total_faculty': total_faculty,
        'total_departments': total_departments,
        'total_courses': total_courses,
        'total_rooms': total_rooms,
    }

    # Department stats with avg_attendance
    department_stats = []
    for dept in Department.objects.filter(is_active=True):
        dept.update_counts()
        # Calculate avg attendance for this department
        dept_attendance = Attendance.objects.filter(
            course_allocation__course__department=dept
        )
        dept_total = dept_attendance.count()
        dept_present = dept_attendance.filter(status__in=['Present', 'Late']).count()
        avg_attendance = round((dept_present / dept_total * 100), 1) if dept_total > 0 else 0

        department_stats.append({
            'department_code': dept.department_code,
            'department_name': dept.department_name,
            'total_students': dept.total_students,
            'total_faculty': dept.total_faculty,
            'total_courses': dept.courses.filter(is_active=True).count(),
            'avg_attendance': avg_attendance,
        })

    # Attendance overview - today, this week, this month
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)

    def calc_attendance_pct(qs):
        total = qs.count()
        present = qs.filter(status__in=['Present', 'Late']).count()
        return round((present / total * 100), 1) if total > 0 else 0

    today_attendance = Attendance.objects.filter(date=today)
    week_attendance = Attendance.objects.filter(date__gte=week_start, date__lte=today)
    month_attendance = Attendance.objects.filter(date__gte=month_start, date__lte=today)

    # Today's classes info from timetable
    day_name = today.strftime('%A')
    total_classes_today = Timetable.objects.filter(
        day_of_week=day_name, is_active=True
    ).count()
    classes_completed = today_attendance.values('course_allocation', 'date').distinct().count()

    attendance_overview = {
        'today_percentage': calc_attendance_pct(today_attendance),
        'week_percentage': calc_attendance_pct(week_attendance),
        'month_percentage': calc_attendance_pct(month_attendance),
        'total_classes_today': total_classes_today,
        'classes_completed': classes_completed,
    }

    # Recent notifications
    recent_notifications = Notification.objects.order_by('-created_at')[:10]
    notification_list = [
        {
            'id': str(n.id),
            'title': n.title,
            'message': n.message[:100],
            'notification_type': n.notification_type,
            'priority': n.priority,
            'is_read': n.is_read,
            'created_at': n.created_at.isoformat(),
        }
        for n in recent_notifications
    ]

    return Response({
        'stats': stats,
        'department_stats': department_stats,
        'attendance_overview': attendance_overview,
        'recent_notifications': notification_list,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_attendance(request):
    """Attendance analytics."""
    academic_year = request.query_params.get('academic_year')
    semester = request.query_params.get('semester')

    qs = Attendance.objects.all()
    if academic_year:
        qs = qs.filter(course_allocation__academic_year=academic_year)
    if semester:
        qs = qs.filter(course_allocation__semester=semester)

    total = qs.count()
    by_status = {
        'Present': qs.filter(status='Present').count(),
        'Absent': qs.filter(status='Absent').count(),
        'Late': qs.filter(status='Late').count(),
        'Excused': qs.filter(status='Excused').count(),
    }
    rate = round(
        ((by_status['Present'] + by_status['Late']) / total * 100), 1
    ) if total > 0 else 0

    return Response({
        'success': True,
        'data': {
            'total_records': total,
            'by_status': by_status,
            'attendance_rate': rate,
        }
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_courses(request):
    """Course analytics."""
    total_courses = Course.objects.filter(is_active=True).count()
    by_type = {
        'Theory': Course.objects.filter(is_active=True, course_type='Theory').count(),
        'Lab': Course.objects.filter(is_active=True, course_type='Lab').count(),
        'Project': Course.objects.filter(is_active=True, course_type='Project').count(),
    }
    total_enrollments = Enrollment.objects.filter(status='Enrolled', is_active=True).count()

    return Response({
        'success': True,
        'data': {
            'total_courses': total_courses,
            'by_type': by_type,
            'total_active_enrollments': total_enrollments,
        }
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_departments(request):
    """Department analytics."""
    departments = []
    for dept in Department.objects.filter(is_active=True):
        dept.update_counts()
        departments.append({
            'department_code': dept.department_code,
            'department_name': dept.department_name,
            'students': dept.total_students,
            'faculty': dept.total_faculty,
            'courses': dept.courses.filter(is_active=True).count(),
        })

    return Response({
        'success': True,
        'data': {'departments': departments},
    })
