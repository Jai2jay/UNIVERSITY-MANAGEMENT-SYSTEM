"""
Exam scheduling algorithm.
"""
import logging
from datetime import datetime, timedelta, date
from collections import defaultdict
from apps.courses.models import Course, Enrollment
from apps.timetable.models import Room
from apps.exams.models import Exam

logger = logging.getLogger(__name__)


def generate_exam_schedule(academic_year, semester, exam_type, start_date, end_date, time_slots=None):
    """
    Generate an exam schedule for the given parameters.

    Algorithm:
    1. Get all courses for the semester
    2. Get student enrollments per course (to detect conflicts)
    3. Build a conflict graph where courses that share students are connected
    4. Use greedy graph coloring to assign exam slots
    5. Assign rooms based on enrollment count

    Args:
        academic_year: e.g., "2024-2025"
        semester: e.g., "Fall"
        exam_type: e.g., "Mid-Term"
        start_date: Date object
        end_date: Date object
        time_slots: List of "HH:MM-HH:MM" strings

    Returns:
        dict with success status, scheduled exams, conflicts
    """
    if time_slots is None:
        time_slots = ['09:00-12:00', '14:00-17:00']

    # Parse time slots
    parsed_slots = []
    for slot in time_slots:
        parts = slot.split('-')
        start = parts[0].strip()
        end = parts[1].strip()
        parsed_slots.append((start, end))

    # Get all courses for the semester
    from apps.courses.models import CourseAllocation
    allocations = CourseAllocation.objects.filter(
        academic_year=academic_year, semester=semester, is_active=True
    ).select_related('course')

    courses = list(set(a.course for a in allocations))

    if not courses:
        return {
            'success': False,
            'message': 'No courses found for this semester.',
            'exams_scheduled': 0,
            'conflicts': [],
        }

    # Build student enrollment mapping
    course_students = {}
    for course in courses:
        student_ids = set(
            Enrollment.objects.filter(
                course=course, status='Enrolled', is_active=True
            ).values_list('student_id', flat=True)
        )
        course_students[course.id] = student_ids

    # Build conflict graph: courses sharing students
    conflict_graph = defaultdict(set)
    course_list = list(courses)
    for i in range(len(course_list)):
        for j in range(i + 1, len(course_list)):
            c1, c2 = course_list[i], course_list[j]
            shared = course_students.get(c1.id, set()) & course_students.get(c2.id, set())
            if shared:
                conflict_graph[c1.id].add(c2.id)
                conflict_graph[c2.id].add(c1.id)

    # Generate exam dates (excluding Sundays)
    exam_dates = []
    current = start_date
    while current <= end_date:
        if current.weekday() != 6:  # Skip Sunday
            exam_dates.append(current)
        current += timedelta(days=1)

    # Generate all available slots
    available_slots = []
    for d in exam_dates:
        for start, end in parsed_slots:
            available_slots.append((d, start, end))

    if not available_slots:
        return {
            'success': False,
            'message': 'No available exam slots in the given date range.',
            'exams_scheduled': 0,
            'conflicts': [],
        }

    # Get available rooms sorted by capacity
    rooms = list(Room.objects.filter(
        is_available=True, room_type__in=['Classroom', 'Auditorium', 'Seminar Hall']
    ).order_by('-capacity'))

    if not rooms:
        return {
            'success': False,
            'message': 'No available rooms for exams.',
            'exams_scheduled': 0,
            'conflicts': ['No rooms available'],
        }

    # Greedy coloring: assign each course to a slot avoiding conflicts
    # Sort courses by number of conflicts (most constrained first)
    sorted_courses = sorted(
        course_list,
        key=lambda c: len(conflict_graph.get(c.id, set())),
        reverse=True
    )

    course_slot = {}  # course_id -> slot index
    slot_courses = defaultdict(list)  # slot_index -> list of course_ids

    for course in sorted_courses:
        assigned = False
        for slot_idx, slot in enumerate(available_slots):
            # Check if any conflicting course is in this slot
            conflicting = conflict_graph.get(course.id, set())
            slot_conflict = False
            for c_id in slot_courses[slot_idx]:
                if c_id in conflicting:
                    slot_conflict = True
                    break

            if not slot_conflict:
                course_slot[course.id] = slot_idx
                slot_courses[slot_idx].append(course.id)
                assigned = True
                break

        if not assigned:
            # Force assign to first slot (will have conflicts)
            course_slot[course.id] = 0
            slot_courses[0].append(course.id)

    # Assign rooms and create exams
    room_usage = defaultdict(set)  # (date, start) -> set of room_ids
    created_exams = []
    conflicts = []

    for course in sorted_courses:
        slot_idx = course_slot[course.id]
        exam_date, start_str, end_str = available_slots[slot_idx]

        start_h, start_m = map(int, start_str.split(':'))
        end_h, end_m = map(int, end_str.split(':'))
        from datetime import time as dt_time
        start_time = dt_time(start_h, start_m)
        end_time = dt_time(end_h, end_m)
        duration = (end_h * 60 + end_m) - (start_h * 60 + start_m)

        # Find room
        enrollment_count = len(course_students.get(course.id, set()))
        if enrollment_count == 0:
            enrollment_count = 30

        slot_key = (exam_date, start_str)
        room_found = None
        for room in rooms:
            if room.id not in room_usage[slot_key] and room.capacity >= enrollment_count:
                room_found = room
                break

        if not room_found:
            for room in rooms:
                if room.id not in room_usage[slot_key]:
                    room_found = room
                    break

        if not room_found:
            room_found = rooms[0]
            conflicts.append(f"No available room for {course.course_code} on {exam_date}")

        room_usage[slot_key].add(room_found.id)

        exam = Exam.objects.create(
            exam_name=f"{exam_type} - {course.course_name}",
            exam_type=exam_type,
            course=course,
            academic_year=academic_year,
            semester=semester,
            exam_date=exam_date,
            start_time=start_time,
            end_time=end_time,
            duration_minutes=duration,
            room=room_found,
            total_marks=100,
            is_active=True,
        )
        created_exams.append(exam)

    return {
        'success': len(conflicts) == 0,
        'message': f'Exam schedule generated. {len(created_exams)} exams scheduled.'
                   + (f' {len(conflicts)} issues found.' if conflicts else ''),
        'exams_scheduled': len(created_exams),
        'conflicts': conflicts,
    }


def check_exam_conflicts(exam_id=None, course_id=None, exam_date=None, start_time=None, end_time=None, room_id=None):
    """
    Check for conflicts with a proposed or existing exam.
    """
    conflicts = []

    if room_id and exam_date and start_time and end_time:
        room_conflicts = Exam.objects.filter(
            room_id=room_id, exam_date=exam_date, is_active=True,
            start_time__lt=end_time, end_time__gt=start_time
        )
        if exam_id:
            room_conflicts = room_conflicts.exclude(id=exam_id)
        for c in room_conflicts:
            conflicts.append(
                f"Room conflict: {c.course.course_code} at {c.start_time}-{c.end_time}"
            )

    if course_id and exam_date and start_time and end_time:
        # Check student conflicts
        course_students = set(
            Enrollment.objects.filter(
                course_id=course_id, status='Enrolled'
            ).values_list('student_id', flat=True)
        )

        overlapping_exams = Exam.objects.filter(
            exam_date=exam_date, is_active=True,
            start_time__lt=end_time, end_time__gt=start_time
        )
        if exam_id:
            overlapping_exams = overlapping_exams.exclude(id=exam_id)

        for exam in overlapping_exams:
            exam_students = set(
                Enrollment.objects.filter(
                    course=exam.course, status='Enrolled'
                ).values_list('student_id', flat=True)
            )
            shared = course_students & exam_students
            if shared:
                conflicts.append(
                    f"Student conflict: {len(shared)} students also have "
                    f"{exam.course.course_code} at {exam.start_time}-{exam.end_time}"
                )

    return conflicts
