"""
Management command to seed the database with sample data.
"""
import random
from datetime import date, time, timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.users.models import User, Student, Faculty, AdminProfile
from apps.departments.models import Department
from apps.courses.models import Course, CourseAllocation, Enrollment
from apps.timetable.models import Room, Timetable
from apps.attendance.models import Attendance
from apps.exams.models import Exam, ExamSupervision
from apps.notifications.models import Notification


class Command(BaseCommand):
    help = 'Seed the database with sample data'

    def add_arguments(self, parser):
        parser.add_argument('--clear', action='store_true', help='Clear existing data before seeding')

    def handle(self, *args, **options):
        if options['clear']:
            self.stdout.write('Clearing existing data...')
            Notification.objects.all().delete()
            ExamSupervision.objects.all().delete()
            Exam.objects.all().delete()
            Attendance.objects.all().delete()
            Timetable.objects.all().delete()
            Room.objects.all().delete()
            Enrollment.objects.all().delete()
            CourseAllocation.objects.all().delete()
            Course.objects.all().delete()
            Student.objects.all().delete()
            Faculty.objects.all().delete()
            AdminProfile.objects.all().delete()
            Department.objects.all().delete()
            User.objects.filter(is_superuser=False).delete()
            self.stdout.write(self.style.SUCCESS('Cleared all data.'))

        self.stdout.write('Seeding data...\n')

        departments = self._create_departments()
        faculty_list = self._create_faculty(departments)
        students = self._create_students(departments)
        admin_profiles = self._create_admins(departments)
        courses = self._create_courses(departments)
        allocations = self._create_allocations(courses, faculty_list)
        self._create_enrollments(students, courses, allocations)
        rooms = self._create_rooms()
        self._create_timetable(allocations, rooms)
        self._create_attendance(students, allocations, faculty_list)
        exams = self._create_exams(courses, rooms)
        self._create_exam_supervision(exams, faculty_list)
        self._create_notifications(admin_profiles)

        # Update department counts
        for dept in departments:
            dept.update_counts()

        self.stdout.write(self.style.SUCCESS('\nDatabase seeded successfully!'))

    def _create_departments(self):
        self.stdout.write('  Creating departments...')
        dept_data = [
            ('CSE', 'Computer Science and Engineering', 'Block A', 2005,
             'Focuses on software development, algorithms, AI, and data science.'),
            ('ECE', 'Electronics and Communication Engineering', 'Block B', 2005,
             'Covers electronics, embedded systems, VLSI, and communication systems.'),
            ('ME', 'Mechanical Engineering', 'Block C', 2008,
             'Deals with thermodynamics, manufacturing, design, and robotics.'),
            ('CE', 'Civil Engineering', 'Block D', 2008,
             'Covers structural engineering, geotechnical, and environmental engineering.'),
            ('EEE', 'Electrical and Electronics Engineering', 'Block B', 2010,
             'Focuses on power systems, control systems, and renewable energy.'),
            ('IT', 'Information Technology', 'Block A', 2012,
             'Covers web technologies, networking, databases, and cybersecurity.'),
        ]
        departments = []
        for code, name, building, year, desc in dept_data:
            dept, _ = Department.objects.get_or_create(
                department_code=code,
                defaults={
                    'department_name': name,
                    'building': building,
                    'established_year': year,
                    'description': desc,
                }
            )
            departments.append(dept)
        self.stdout.write(f'    Created {len(departments)} departments')
        return departments

    def _create_faculty(self, departments):
        self.stdout.write('  Creating faculty...')
        faculty_data = [
            # CSE faculty
            ('Rajesh', 'Kumar', 'rajesh.kumar@university.edu', 'FAC2020001', 'Male',
             'Machine Learning', 'PhD', 12, '2020-06-15', 0, '9876543210'),
            ('Priya', 'Sharma', 'priya.sharma@university.edu', 'FAC2020002', 'Female',
             'Data Structures', 'PhD', 10, '2020-07-01', 0, '9876543211'),
            ('Amit', 'Singh', 'amit.singh@university.edu', 'FAC2021001', 'Male',
             'Database Systems', 'M.Tech', 8, '2021-01-10', 0, '9876543212'),
            # ECE faculty
            ('Sanjay', 'Patel', 'sanjay.patel@university.edu', 'FAC2019001', 'Male',
             'VLSI Design', 'PhD', 15, '2019-06-01', 1, '9876543213'),
            ('Anita', 'Desai', 'anita.desai@university.edu', 'FAC2020003', 'Female',
             'Signal Processing', 'PhD', 11, '2020-08-01', 1, '9876543214'),
            # ME faculty
            ('Vikram', 'Reddy', 'vikram.reddy@university.edu', 'FAC2018001', 'Male',
             'Thermodynamics', 'PhD', 18, '2018-06-15', 2, '9876543215'),
            ('Deepa', 'Menon', 'deepa.menon@university.edu', 'FAC2021002', 'Female',
             'Manufacturing', 'M.Tech', 7, '2021-07-01', 2, '9876543216'),
            # CE faculty
            ('Suresh', 'Nair', 'suresh.nair@university.edu', 'FAC2019002', 'Male',
             'Structural Engineering', 'PhD', 14, '2019-08-01', 3, '9876543217'),
            # EEE faculty
            ('Kavitha', 'Iyer', 'kavitha.iyer@university.edu', 'FAC2020004', 'Female',
             'Power Systems', 'PhD', 9, '2020-06-20', 4, '9876543218'),
            # IT faculty
            ('Arjun', 'Das', 'arjun.das@university.edu', 'FAC2022001', 'Male',
             'Web Technologies', 'M.Tech', 5, '2022-01-15', 5, '9876543219'),
            ('Meera', 'Joshi', 'meera.joshi@university.edu', 'FAC2021003', 'Female',
             'Cybersecurity', 'PhD', 8, '2021-06-01', 5, '9876543220'),
        ]
        faculty_list = []
        for fname, lname, email, fid, gender, spec, qual, exp, jdate, dept_idx, phone in faculty_data:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'first_name': fname,
                    'last_name': lname,
                    'user_type': 'faculty',
                }
            )
            if created:
                user.set_password('faculty123')
                user.save()
            faculty, _ = Faculty.objects.get_or_create(
                faculty_id=fid,
                defaults={
                    'user': user,
                    'phone_number': phone,
                    'date_of_birth': date(1980 + random.randint(0, 10), random.randint(1, 12), random.randint(1, 28)),
                    'gender': gender,
                    'department': departments[dept_idx],
                    'specialization': spec,
                    'qualification': qual,
                    'experience_years': exp,
                    'joining_date': date.fromisoformat(jdate),
                }
            )
            faculty_list.append(faculty)

        # Set HODs
        for i, dept in enumerate(departments):
            dept_faculty = [f for f in faculty_list if f.department == dept]
            if dept_faculty:
                dept.head_of_department = dept_faculty[0]
                dept.save()

        self.stdout.write(f'    Created {len(faculty_list)} faculty members')
        return faculty_list

    def _create_students(self, departments):
        self.stdout.write('  Creating students...')
        first_names_m = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh',
                         'Krishna', 'Ishaan', 'Shaurya', 'Rohan', 'Nikhil', 'Rahul', 'Karan']
        first_names_f = ['Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Isha', 'Kavya', 'Riya',
                         'Priya', 'Neha', 'Pooja', 'Shreya', 'Tanvi', 'Simran', 'Nisha']
        last_names = ['Sharma', 'Verma', 'Patel', 'Gupta', 'Singh', 'Kumar', 'Reddy',
                      'Joshi', 'Nair', 'Das', 'Mehta', 'Shah', 'Iyer', 'Rao', 'Bhat']

        students = []
        counter = 1
        for dept_idx, dept in enumerate(departments):
            for year in range(1, 5):
                for section in ['A', 'B']:
                    num_students = random.randint(3, 5)
                    for _ in range(num_students):
                        is_female = random.random() < 0.4
                        fname = random.choice(first_names_f if is_female else first_names_m)
                        lname = random.choice(last_names)
                        gender = 'Female' if is_female else 'Male'
                        sid = f'STU2024{counter:03d}'
                        email = f'{fname.lower()}.{lname.lower()}{counter}@university.edu'

                        user, created = User.objects.get_or_create(
                            email=email,
                            defaults={
                                'first_name': fname,
                                'last_name': lname,
                                'user_type': 'student',
                            }
                        )
                        if created:
                            user.set_password('student123')
                            user.save()

                        student, _ = Student.objects.get_or_create(
                            student_id=sid,
                            defaults={
                                'user': user,
                                'phone_number': f'98765{counter:05d}',
                                'date_of_birth': date(2000 + random.randint(0, 4), random.randint(1, 12), random.randint(1, 28)),
                                'gender': gender,
                                'department': dept,
                                'year': year,
                                'section': section,
                                'enrollment_date': date(2024 - year + 1, 7, 1),
                            }
                        )
                        students.append(student)
                        counter += 1

        self.stdout.write(f'    Created {len(students)} students')
        return students

    def _create_admins(self, departments):
        self.stdout.write('  Creating admin profiles...')
        admin_data = [
            ('Super', 'Administrator', 'superadmin@university.edu', 'ADM2020001', 'Super Admin', None, '9800000001'),
            ('Ramesh', 'Babu', 'ramesh.babu@university.edu', 'ADM2021001', 'Department Admin', 0, '9800000002'),
            ('Lakshmi', 'Devi', 'lakshmi.devi@university.edu', 'ADM2021002', 'Exam Controller', None, '9800000003'),
        ]
        admins = []
        for fname, lname, email, aid, role, dept_idx, phone in admin_data:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'first_name': fname,
                    'last_name': lname,
                    'user_type': 'admin',
                    'is_staff': True,
                }
            )
            if created:
                user.set_password('admin123')
                user.save()

            admin, _ = AdminProfile.objects.get_or_create(
                admin_id=aid,
                defaults={
                    'user': user,
                    'phone_number': phone,
                    'role': role,
                    'department': departments[dept_idx] if dept_idx is not None else None,
                }
            )
            admins.append(admin)

        # Also create admin profile for the existing superuser if needed
        try:
            su = User.objects.get(email='admin@university.edu')
            admin, created = AdminProfile.objects.get_or_create(
                user=su,
                defaults={
                    'admin_id': 'ADM2024001',
                    'phone_number': '9800000000',
                    'role': 'Super Admin',
                }
            )
            if created:
                admins.append(admin)
        except User.DoesNotExist:
            pass

        self.stdout.write(f'    Created {len(admins)} admin profiles')
        return admins

    def _create_courses(self, departments):
        self.stdout.write('  Creating courses...')
        course_data = [
            # CSE courses
            ('CS101', 'Introduction to Programming', 'Theory', 4, 1, 0, False),
            ('CS102', 'Programming Lab', 'Lab', 2, 1, 0, False),
            ('CS201', 'Data Structures and Algorithms', 'Theory', 4, 3, 0, False),
            ('CS202', 'Database Management Systems', 'Theory', 3, 3, 0, False),
            ('CS301', 'Operating Systems', 'Theory', 4, 5, 0, False),
            ('CS302', 'Computer Networks', 'Theory', 3, 5, 0, False),
            ('CS401', 'Machine Learning', 'Theory', 3, 7, 0, True),
            ('CS402', 'Cloud Computing', 'Theory', 3, 7, 0, True),
            # ECE courses
            ('EC101', 'Basic Electronics', 'Theory', 4, 1, 1, False),
            ('EC102', 'Electronics Lab', 'Lab', 2, 1, 1, False),
            ('EC201', 'Digital Electronics', 'Theory', 4, 3, 1, False),
            ('EC301', 'VLSI Design', 'Theory', 3, 5, 1, False),
            ('EC302', 'Signal Processing', 'Theory', 3, 5, 1, False),
            # ME courses
            ('ME101', 'Engineering Mechanics', 'Theory', 4, 1, 2, False),
            ('ME201', 'Thermodynamics', 'Theory', 4, 3, 2, False),
            ('ME301', 'Manufacturing Processes', 'Theory', 3, 5, 2, False),
            ('ME302', 'Machine Design', 'Theory', 3, 5, 2, False),
            # CE courses
            ('CV101', 'Engineering Drawing', 'Theory', 3, 1, 3, False),
            ('CV201', 'Strength of Materials', 'Theory', 4, 3, 3, False),
            ('CV301', 'Structural Analysis', 'Theory', 4, 5, 3, False),
            # EEE courses
            ('EE101', 'Basic Electrical Engineering', 'Theory', 4, 1, 4, False),
            ('EE201', 'Circuit Theory', 'Theory', 4, 3, 4, False),
            ('EE301', 'Power Systems', 'Theory', 3, 5, 4, False),
            # IT courses
            ('IT101', 'Web Technologies', 'Theory', 3, 1, 5, False),
            ('IT102', 'Web Lab', 'Lab', 2, 1, 5, False),
            ('IT201', 'Software Engineering', 'Theory', 3, 3, 5, False),
            ('IT301', 'Information Security', 'Theory', 3, 5, 5, False),
            ('IT302', 'Mobile App Development', 'Theory', 3, 5, 5, True),
        ]
        courses = []
        for code, name, ctype, credits, sem, dept_idx, elective in course_data:
            course, _ = Course.objects.get_or_create(
                course_code=code,
                defaults={
                    'course_name': name,
                    'course_type': ctype,
                    'credits': credits,
                    'semester': sem,
                    'department': departments[dept_idx],
                    'description': f'{name} - A comprehensive course offered by the {departments[dept_idx].department_name} department.',
                    'max_capacity': 60,
                    'is_elective': elective,
                }
            )
            courses.append(course)
        self.stdout.write(f'    Created {len(courses)} courses')
        return courses

    def _create_allocations(self, courses, faculty_list):
        self.stdout.write('  Creating course allocations...')
        allocations = []
        academic_year = '2025-2026'

        for course in courses:
            dept_faculty = [f for f in faculty_list if f.department == course.department]
            if not dept_faculty:
                continue
            faculty = random.choice(dept_faculty)
            for section in ['A', 'B']:
                alloc, _ = CourseAllocation.objects.get_or_create(
                    course=course,
                    faculty=faculty,
                    academic_year=academic_year,
                    semester='Spring',
                    section=section,
                    defaults={
                        'year': (course.semester + 1) // 2,
                    }
                )
                allocations.append(alloc)
        self.stdout.write(f'    Created {len(allocations)} course allocations')
        return allocations

    def _create_enrollments(self, students, courses, allocations):
        self.stdout.write('  Creating enrollments...')
        count = 0
        for student in students:
            dept_courses = [c for c in courses if c.department == student.department]
            year_courses = [c for c in dept_courses if (c.semester + 1) // 2 == student.year]
            if not year_courses:
                continue

            for course in year_courses[:4]:  # max 4 courses per student
                matching_allocs = [
                    a for a in allocations
                    if a.course == course and a.section == student.section
                ]
                if not matching_allocs:
                    continue
                alloc = matching_allocs[0]
                _, created = Enrollment.objects.get_or_create(
                    student=student,
                    course=course,
                    academic_year='2025-2026',
                    semester='Spring',
                    defaults={
                        'course_allocation': alloc,
                        'status': random.choice(['Enrolled', 'Enrolled', 'Enrolled', 'Completed']),
                    }
                )
                if created:
                    count += 1
        self.stdout.write(f'    Created {count} enrollments')

    def _create_rooms(self):
        self.stdout.write('  Creating rooms...')
        room_data = [
            # Block A classrooms
            ('A101', 'Lecture Hall 1', 'Block A', 'Classroom', 60, 1, True, True, False, 0),
            ('A102', 'Lecture Hall 2', 'Block A', 'Classroom', 60, 1, True, True, False, 0),
            ('A201', 'Lecture Hall 3', 'Block A', 'Classroom', 80, 2, True, True, False, 0),
            ('A202', 'Seminar Room 1', 'Block A', 'Seminar Hall', 40, 2, True, True, False, 0),
            ('A301', 'CS Lab 1', 'Block A', 'Lab', 40, 3, True, True, True, 40),
            ('A302', 'CS Lab 2', 'Block A', 'Lab', 40, 3, True, True, True, 40),
            # Block B
            ('B101', 'Lecture Hall 4', 'Block B', 'Classroom', 60, 1, True, True, False, 0),
            ('B102', 'Lecture Hall 5', 'Block B', 'Classroom', 60, 1, True, False, False, 0),
            ('B201', 'ECE Lab', 'Block B', 'Lab', 30, 2, True, True, True, 30),
            ('B301', 'Auditorium', 'Block B', 'Auditorium', 100, 3, True, True, False, 0),
            # Block C
            ('C101', 'Lecture Hall 6', 'Block C', 'Classroom', 60, 1, True, True, False, 0),
            ('C201', 'ME Workshop', 'Block C', 'Lab', 30, 2, False, False, False, 0),
            # Block D
            ('D101', 'Lecture Hall 7', 'Block D', 'Classroom', 60, 1, True, True, False, 0),
            ('D201', 'CE Lab', 'Block D', 'Lab', 30, 2, True, True, False, 0),
        ]
        rooms = []
        for rnum, rname, building, rtype, cap, floor, proj, ac, comp, ncomp in room_data:
            room, _ = Room.objects.get_or_create(
                room_number=rnum,
                defaults={
                    'room_name': rname,
                    'building': building,
                    'room_type': rtype,
                    'capacity': cap,
                    'floor': floor,
                    'has_projector': proj,
                    'has_ac': ac,
                    'has_computers': comp,
                    'number_of_computers': ncomp,
                }
            )
            rooms.append(room)
        self.stdout.write(f'    Created {len(rooms)} rooms')
        return rooms

    def _create_timetable(self, allocations, rooms):
        self.stdout.write('  Creating timetable...')
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
        time_slots = [
            (time(9, 0), time(10, 0)),
            (time(10, 0), time(11, 0)),
            (time(11, 0), time(12, 0)),
            (time(13, 0), time(14, 0)),
            (time(14, 0), time(15, 0)),
            (time(15, 0), time(16, 0)),
        ]
        classrooms = [r for r in rooms if r.room_type in ('Classroom', 'Auditorium')]
        labs = [r for r in rooms if r.room_type == 'Lab']

        count = 0
        used_slots = set()  # (room_id, day, start_time)

        for alloc in allocations:
            # Each allocation gets 2-3 slots per week
            num_slots = 2 if alloc.course.course_type == 'Lab' else 3
            assigned = 0
            attempts = 0

            while assigned < num_slots and attempts < 50:
                attempts += 1
                day = random.choice(days)
                slot_idx = random.randint(0, len(time_slots) - 1)
                start_t, end_t = time_slots[slot_idx]

                if alloc.course.course_type == 'Lab' and labs:
                    room = random.choice(labs)
                elif classrooms:
                    room = random.choice(classrooms)
                else:
                    continue

                slot_key = (str(room.id), day, str(start_t))
                if slot_key in used_slots:
                    continue

                used_slots.add(slot_key)
                Timetable.objects.get_or_create(
                    course_allocation=alloc,
                    day_of_week=day,
                    start_time=start_t,
                    defaults={
                        'room': room,
                        'end_time': end_t,
                        'academic_year': '2025-2026',
                        'semester': 'Spring',
                    }
                )
                assigned += 1
                count += 1

        self.stdout.write(f'    Created {count} timetable entries')

    def _create_attendance(self, students, allocations, faculty_list):
        self.stdout.write('  Creating attendance records...')
        count = 0
        today = timezone.now().date()
        statuses = ['Present', 'Present', 'Present', 'Present', 'Absent', 'Late', 'Excused']

        # Create attendance for the past 2 weeks
        for day_offset in range(1, 11):
            att_date = today - timedelta(days=day_offset)
            if att_date.weekday() >= 5:  # Skip weekends
                continue

            for alloc in allocations[:20]:  # Limit to avoid too many records
                dept_students = [
                    s for s in students
                    if s.department == alloc.course.department
                    and s.year == alloc.year
                    and s.section == alloc.section
                ]
                if not dept_students:
                    continue

                marker = next(
                    (f for f in faculty_list if f == alloc.faculty),
                    faculty_list[0]
                )

                for student in dept_students[:6]:  # Limit students per class
                    _, created = Attendance.objects.get_or_create(
                        student=student,
                        course_allocation=alloc,
                        date=att_date,
                        defaults={
                            'status': random.choice(statuses),
                            'marked_by': marker,
                        }
                    )
                    if created:
                        count += 1

        self.stdout.write(f'    Created {count} attendance records')

    def _create_exams(self, courses, rooms):
        self.stdout.write('  Creating exams...')
        exams = []
        today = timezone.now().date()
        classrooms = [r for r in rooms if r.room_type in ('Classroom', 'Auditorium')]

        for i, course in enumerate(courses):
            # Mid-term exam (past)
            mid_date = today - timedelta(days=random.randint(10, 30))
            exam, _ = Exam.objects.get_or_create(
                exam_name=f'{course.course_name} Mid-Term',
                course=course,
                exam_type='Mid-Term',
                defaults={
                    'academic_year': '2025-2026',
                    'semester': 'Spring',
                    'exam_date': mid_date,
                    'start_time': time(9, 0),
                    'end_time': time(12, 0),
                    'duration_minutes': 180,
                    'room': classrooms[i % len(classrooms)],
                    'total_marks': 50,
                    'instructions': f'Answer all questions. Total time: 3 hours. No electronic devices allowed.',
                }
            )
            exams.append(exam)

            # End-term exam (future)
            end_date = today + timedelta(days=random.randint(15, 45))
            exam2, _ = Exam.objects.get_or_create(
                exam_name=f'{course.course_name} End-Term',
                course=course,
                exam_type='End-Term',
                defaults={
                    'academic_year': '2025-2026',
                    'semester': 'Spring',
                    'exam_date': end_date,
                    'start_time': time(9, 0),
                    'end_time': time(12, 0),
                    'duration_minutes': 180,
                    'room': classrooms[(i + 1) % len(classrooms)],
                    'total_marks': 100,
                    'instructions': f'Answer all sections. Total time: 3 hours.',
                }
            )
            exams.append(exam2)

            # Quiz
            quiz_date = today - timedelta(days=random.randint(5, 20))
            exam3, _ = Exam.objects.get_or_create(
                exam_name=f'{course.course_name} Quiz 1',
                course=course,
                exam_type='Quiz',
                defaults={
                    'academic_year': '2025-2026',
                    'semester': 'Spring',
                    'exam_date': quiz_date,
                    'start_time': time(14, 0),
                    'end_time': time(15, 0),
                    'duration_minutes': 60,
                    'room': classrooms[i % len(classrooms)],
                    'total_marks': 20,
                    'instructions': f'MCQ-based quiz. 20 questions, 1 mark each.',
                }
            )
            exams.append(exam3)

        self.stdout.write(f'    Created {len(exams)} exams')
        return exams

    def _create_exam_supervision(self, exams, faculty_list):
        self.stdout.write('  Creating exam supervision...')
        count = 0
        for exam in exams:
            dept_faculty = [f for f in faculty_list if f.department == exam.course.department]
            if not dept_faculty:
                continue
            # Primary supervisor
            primary = dept_faculty[0]
            _, created = ExamSupervision.objects.get_or_create(
                exam=exam,
                faculty=primary,
                defaults={'supervision_role': 'Primary'}
            )
            if created:
                count += 1

            # Optional assistant
            if len(dept_faculty) > 1:
                assistant = dept_faculty[1]
                _, created = ExamSupervision.objects.get_or_create(
                    exam=exam,
                    faculty=assistant,
                    defaults={'supervision_role': 'Assistant'}
                )
                if created:
                    count += 1

        self.stdout.write(f'    Created {count} exam supervision entries')

    def _create_notifications(self, admin_profiles):
        self.stdout.write('  Creating notifications...')
        now = timezone.now()
        notif_data = [
            ('Mid-Term Exam Schedule Released', 'The mid-term examination schedule for Spring 2025-2026 has been published. Please check the exam portal for details.', 'Exam', 'High', 'All'),
            ('Library Hours Extended', 'The university library will have extended hours (8 AM - 10 PM) during the exam period.', 'General', 'Medium', 'All'),
            ('Attendance Warning', 'Students with attendance below 75% are advised to meet their respective HODs immediately.', 'Attendance', 'High', 'Student'),
            ('Faculty Meeting Scheduled', 'An all-faculty meeting is scheduled for Monday at 3 PM in the Auditorium.', 'General', 'Medium', 'Faculty'),
            ('New Timetable Published', 'The revised timetable for Spring semester 2025-2026 has been published.', 'Timetable', 'High', 'All'),
            ('Semester Fee Reminder', 'Last date for paying semester fees is approaching. Please clear your dues.', 'General', 'High', 'Student'),
            ('Research Paper Submission', 'Faculty members are encouraged to submit research papers for the annual conference.', 'General', 'Low', 'Faculty'),
            ('Campus Maintenance Notice', 'Block C will undergo maintenance work this weekend. Classes relocated to Block A.', 'General', 'Medium', 'All'),
            ('End-Term Exam Registration Open', 'End-term exam registration is now open. Register before the deadline.', 'Exam', 'High', 'Student'),
            ('Holiday Announcement', 'The university will remain closed on March 14 for Pi Day celebrations.', 'General', 'Low', 'All'),
        ]

        admin = admin_profiles[0] if admin_profiles else None
        count = 0
        for title, msg, ntype, priority, recipient in notif_data:
            _, created = Notification.objects.get_or_create(
                title=title,
                defaults={
                    'message': msg,
                    'notification_type': ntype,
                    'priority': priority,
                    'recipient_type': recipient,
                    'sent_via': 'In-App',
                    'sent_at': now - timedelta(hours=random.randint(1, 72)),
                    'created_by': admin,
                }
            )
            if created:
                count += 1

        self.stdout.write(f'    Created {count} notifications')
