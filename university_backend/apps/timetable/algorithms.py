"""
Timetable generation algorithm.
"""
import logging
from collections import defaultdict
from apps.courses.models import CourseAllocation
from apps.timetable.models import Room, Timetable
from apps.courses.models import Enrollment

logger = logging.getLogger(__name__)

DEFAULT_TIME_SLOTS = [
    ('09:00', '10:00'),
    ('10:00', '11:00'),
    ('11:00', '12:00'),
    ('14:00', '15:00'),
    ('15:00', '16:00'),
    ('16:00', '17:00'),
]

DEFAULT_WORKING_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']


def generate_timetable(academic_year, semester, time_slots=None, working_days=None):
    """
    Generate a timetable for the given academic year and semester.

    Uses a greedy constraint-satisfaction approach:
    1. Fetch all course allocations
    2. Sort by constraints (labs first, then by enrollment count)
    3. For each allocation, try to assign slots respecting all constraints
    4. Return results with conflict report

    Args:
        academic_year: e.g., "2024-2025"
        semester: e.g., "Fall"
        time_slots: List of (start, end) tuples. Defaults to standard slots.
        working_days: List of days. Defaults to Mon-Fri.

    Returns:
        dict with success status, created slots, conflicts, etc.
    """
    if time_slots is None:
        time_slots = DEFAULT_TIME_SLOTS
    if working_days is None:
        working_days = DEFAULT_WORKING_DAYS

    # Parse time slots if they come as dicts
    parsed_slots = []
    for slot in time_slots:
        if isinstance(slot, dict):
            start = slot.get('start_time') or slot.get('start')
            end = slot.get('end_time') or slot.get('end')
            parsed_slots.append((start, end))
        else:
            parsed_slots.append(slot)
    time_slots = parsed_slots

    # Clear existing timetable for this period
    Timetable.objects.filter(
        academic_year=academic_year, semester=semester
    ).delete()

    # Fetch all active course allocations
    allocations = CourseAllocation.objects.filter(
        academic_year=academic_year, semester=semester, is_active=True
    ).select_related('course', 'faculty', 'course__department')

    if not allocations.exists():
        return {
            'success': False,
            'message': 'No course allocations found for this period.',
            'total_slots_created': 0,
            'courses_scheduled': 0,
            'conflicts': [],
            'unscheduled_courses': [],
        }

    # Fetch all available rooms
    classrooms = list(Room.objects.filter(
        is_available=True, room_type__in=['Classroom', 'Seminar Hall', 'Auditorium']
    ).order_by('-capacity'))
    labs = list(Room.objects.filter(
        is_available=True, room_type='Lab'
    ).order_by('-capacity'))

    if not classrooms and not labs:
        return {
            'success': False,
            'message': 'No available rooms found.',
            'total_slots_created': 0,
            'courses_scheduled': 0,
            'conflicts': ['No rooms available'],
            'unscheduled_courses': [a.course.course_code for a in allocations],
        }

    # Track occupied slots
    room_schedule = defaultdict(set)       # room_id -> set of (day, start, end)
    faculty_schedule = defaultdict(set)    # faculty_id -> set of (day, start, end)
    group_schedule = defaultdict(set)      # (year, section) -> set of (day, start, end)

    # Calculate required slots per allocation based on credits
    def slots_needed(credits, course_type):
        if course_type == 'Lab':
            return max(1, credits // 2)  # Labs: 2-3 hour blocks count as 1-2 slots
        return credits  # Theory: 1 slot per credit per week

    # Sort allocations: Labs first (harder to schedule), then by enrollment count
    sorted_allocations = sorted(
        allocations,
        key=lambda a: (
            0 if a.course.course_type == 'Lab' else 1,
            -Enrollment.objects.filter(course_allocation=a, status='Enrolled').count()
        )
    )

    total_slots_created = 0
    scheduled_courses = set()
    unscheduled = []
    conflicts = []

    for allocation in sorted_allocations:
        course = allocation.course
        faculty = allocation.faculty
        needed = slots_needed(course.credits, course.course_type)
        is_lab = course.course_type == 'Lab'

        # Get applicable rooms
        applicable_rooms = labs if is_lab else classrooms

        # Get enrollment count for capacity check
        enrollment_count = Enrollment.objects.filter(
            course_allocation=allocation, status='Enrolled'
        ).count()
        if enrollment_count == 0:
            enrollment_count = 30  # Default estimate

        # Filter rooms by capacity
        suitable_rooms = [r for r in applicable_rooms if r.capacity >= enrollment_count]
        if not suitable_rooms:
            suitable_rooms = applicable_rooms  # Fallback: use any available room

        assigned = 0
        days_used = set()

        for day in working_days:
            if assigned >= needed:
                break

            # Try to distribute across days
            if day in days_used and len(working_days) > needed:
                continue

            for start, end in time_slots:
                if assigned >= needed:
                    break

                slot_key = (day, start, end)

                # Check faculty availability
                if slot_key in faculty_schedule[str(faculty.id)]:
                    continue

                # Check student group availability
                group_key = (allocation.year, allocation.section)
                if allocation.section and slot_key in group_schedule[group_key]:
                    continue

                # Find available room
                room_found = None
                for room in suitable_rooms:
                    if slot_key not in room_schedule[str(room.id)]:
                        room_found = room
                        break

                if room_found is None:
                    continue

                # All constraints satisfied - create the slot
                from datetime import time as dt_time
                start_h, start_m = map(int, start.split(':'))
                end_h, end_m = map(int, end.split(':'))

                Timetable.objects.create(
                    course_allocation=allocation,
                    room=room_found,
                    day_of_week=day,
                    start_time=dt_time(start_h, start_m),
                    end_time=dt_time(end_h, end_m),
                    academic_year=academic_year,
                    semester=semester,
                    is_active=True,
                )

                # Mark slots as occupied
                room_schedule[str(room_found.id)].add(slot_key)
                faculty_schedule[str(faculty.id)].add(slot_key)
                if allocation.section:
                    group_schedule[group_key].add(slot_key)

                assigned += 1
                days_used.add(day)
                total_slots_created += 1

        if assigned > 0:
            scheduled_courses.add(course.course_code)

        if assigned < needed:
            unscheduled.append({
                'course_code': course.course_code,
                'course_name': course.course_name,
                'needed': needed,
                'assigned': assigned,
                'reason': 'Insufficient available slots',
            })
            conflicts.append(
                f"{course.course_code}: Could only assign {assigned}/{needed} slots"
            )

    return {
        'success': len(unscheduled) == 0,
        'message': 'Timetable generated successfully' if not unscheduled
                   else f'Timetable partially generated. {len(unscheduled)} course(s) have issues.',
        'total_slots_created': total_slots_created,
        'courses_scheduled': len(scheduled_courses),
        'conflicts': conflicts,
        'unscheduled_courses': unscheduled,
    }


def check_conflicts(course_allocation_id, room_id, day, start_time, end_time, academic_year, semester):
    """
    Check for conflicts with a proposed timetable slot.

    Returns a list of conflict descriptions.
    """
    from apps.courses.models import CourseAllocation as CA
    conflicts = []

    try:
        allocation = CA.objects.get(id=course_allocation_id)
    except CA.DoesNotExist:
        return ['Course allocation not found']

    try:
        room = Room.objects.get(id=room_id)
    except Room.DoesNotExist:
        return ['Room not found']

    # Room conflict
    room_conflicts = Timetable.objects.filter(
        room=room, day_of_week=day,
        academic_year=academic_year, semester=semester,
        is_active=True,
        start_time__lt=end_time, end_time__gt=start_time
    )
    if room_conflicts.exists():
        for c in room_conflicts:
            conflicts.append(
                f"Room {room.room_number} is occupied by "
                f"{c.course_allocation.course.course_code} at {c.start_time}-{c.end_time}"
            )

    # Faculty conflict
    faculty_conflicts = Timetable.objects.filter(
        course_allocation__faculty=allocation.faculty,
        day_of_week=day,
        academic_year=academic_year, semester=semester,
        is_active=True,
        start_time__lt=end_time, end_time__gt=start_time
    )
    if faculty_conflicts.exists():
        for c in faculty_conflicts:
            conflicts.append(
                f"Faculty {allocation.faculty.user.full_name} has "
                f"{c.course_allocation.course.course_code} at {c.start_time}-{c.end_time}"
            )

    # Student group conflict
    if allocation.section:
        group_conflicts = Timetable.objects.filter(
            course_allocation__year=allocation.year,
            course_allocation__section=allocation.section,
            day_of_week=day,
            academic_year=academic_year, semester=semester,
            is_active=True,
            start_time__lt=end_time, end_time__gt=start_time
        )
        if group_conflicts.exists():
            for c in group_conflicts:
                conflicts.append(
                    f"Year {allocation.year} Section {allocation.section} has "
                    f"{c.course_allocation.course.course_code} at {c.start_time}-{c.end_time}"
                )

    return conflicts
