# University Management + Timetable Scheduler Backend

A comprehensive **University Management System** backend built with Django REST Framework, featuring course management, timetable generation, attendance tracking, exam scheduling, and more.

## Tech Stack

- **Backend:** Django 4.2+ / Django REST Framework
- **Database:** PostgreSQL 14+
- **Message Queue:** RabbitMQ
- **Task Queue:** Celery
- **Authentication:** JWT (djangorestframework-simplejwt)
- **CORS:** django-cors-headers
- **PDF Generation:** ReportLab

## Features

- **Multi-role authentication** (Student, Faculty, Admin) with JWT
- **Department & Course management** with full CRUD
- **Automated timetable generation** with conflict detection
- **Attendance tracking** with percentage alerts
- **Exam scheduling** with student conflict avoidance
- **Notification system** (Email + In-App)
- **Dashboard & Analytics** for all user types
- **PDF export** for timetables and exam schedules
- **Background tasks** via Celery + RabbitMQ

## Quick Start

### Prerequisites

- Python 3.10+
- PostgreSQL 14+
- RabbitMQ

### Setup

```bash
# 1. Clone and navigate
cd university_backend

# 2. Create virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment
# Copy .env and update with your database credentials
# Edit .env with your PostgreSQL and RabbitMQ settings

# 5. Create PostgreSQL database
# psql -U postgres
# CREATE DATABASE university_db;

# 6. Run migrations
python manage.py makemigrations users departments courses timetable attendance exams notifications
python manage.py migrate

# 7. Create superuser
python manage.py createsuperuser

# 8. Run development server
python manage.py runserver

# 9. Start Celery worker (separate terminal)
celery -A config worker -l info

# 10. Start Celery beat scheduler (separate terminal)
celery -A config beat -l info
```

### Running Tests

```bash
python manage.py test apps.tests --verbosity=2
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register/student/` | Register student |
| POST | `/api/auth/register/faculty/` | Register faculty |
| POST | `/api/auth/register/admin/` | Register admin |
| POST | `/api/auth/login/` | Login |
| POST | `/api/auth/logout/` | Logout |
| POST | `/api/auth/refresh-token/` | Refresh JWT token |
| POST | `/api/auth/change-password/` | Change password |
| POST | `/api/auth/forgot-password/` | Request password reset |
| POST | `/api/auth/reset-password/` | Reset password |
| GET | `/api/auth/me/` | Get current user profile |

### Students
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/students/` | List/Create students |
| GET/PUT/PATCH/DELETE | `/api/students/{id}/` | Student detail |
| GET | `/api/students/{id}/timetable/` | Student timetable |
| GET | `/api/students/{id}/attendance/` | Student attendance |
| GET | `/api/students/{id}/attendance/summary/` | Attendance summary |
| GET | `/api/students/{id}/courses/` | Enrolled courses |
| POST | `/api/students/{id}/enroll/` | Enroll in course |
| GET | `/api/students/{id}/exams/` | Upcoming exams |
| GET | `/api/students/{id}/notifications/` | Notifications |

### Faculty
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/faculty/` | List/Create faculty |
| GET/PUT/PATCH/DELETE | `/api/faculty/{id}/` | Faculty detail |
| GET | `/api/faculty/{id}/courses/` | Teaching courses |
| GET | `/api/faculty/{id}/timetable/` | Faculty timetable |
| GET | `/api/faculty/{id}/students/` | Students in courses |
| POST | `/api/faculty/{id}/mark-attendance/` | Mark attendance |
| GET | `/api/faculty/{id}/exams/` | Exam supervisions |

### Departments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/departments/` | List/Create |
| GET/PUT/PATCH/DELETE | `/api/departments/{id}/` | Detail |
| GET | `/api/departments/{id}/students/` | Dept students |
| GET | `/api/departments/{id}/faculty/` | Dept faculty |
| GET | `/api/departments/{id}/courses/` | Dept courses |

### Courses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/courses/` | List/Create |
| GET/PUT/PATCH/DELETE | `/api/courses/{id}/` | Detail |
| GET | `/api/courses/{id}/students/` | Enrolled students |
| GET | `/api/courses/{id}/faculty/` | Teaching faculty |
| GET | `/api/courses/search/` | Search with filters |

### Course Allocations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/course-allocations/` | List/Create |
| GET/PUT/PATCH/DELETE | `/api/course-allocations/{id}/` | Detail |
| POST | `/api/course-allocations/bulk-allocate/` | Bulk allocate |

### Enrollments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/enrollments/` | List/Create |
| GET/PUT/DELETE | `/api/enrollments/{id}/` | Detail |
| POST | `/api/enrollments/bulk-enroll/` | Bulk enroll |

### Rooms
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/rooms/` | List/Create |
| GET/PUT/PATCH/DELETE | `/api/rooms/{id}/` | Detail |
| GET | `/api/rooms/available/` | Available rooms |

### Timetable
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/timetables/` | List/Create |
| GET/PUT/PATCH/DELETE | `/api/timetables/{id}/` | Detail |
| POST | `/api/timetables/generate/` | Generate timetable |
| GET | `/api/timetables/student/{id}/` | Student timetable |
| GET | `/api/timetables/faculty/{id}/` | Faculty timetable |
| GET | `/api/timetables/room/{id}/` | Room timetable |
| POST | `/api/timetables/check-conflicts/` | Check conflicts |
| GET | `/api/timetables/download/pdf/` | Download PDF |

### Attendance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/attendance/` | List/Create |
| GET/PUT/DELETE | `/api/attendance/{id}/` | Detail |
| POST | `/api/attendance/mark/` | Mark attendance |
| POST | `/api/attendance/bulk-mark/` | Bulk mark |
| GET | `/api/attendance/student/{id}/` | Student records |
| GET | `/api/attendance/course/{id}/` | Course records |
| GET | `/api/attendance/summary/{id}/` | Student summary |
| GET | `/api/attendance/report/` | Attendance report |

### Exams
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/exams/` | List/Create |
| GET/PUT/PATCH/DELETE | `/api/exams/{id}/` | Detail |
| POST | `/api/exams/generate-schedule/` | Generate schedule |
| GET | `/api/exams/student/{id}/` | Student exams |
| GET | `/api/exams/faculty/{id}/` | Faculty exams |
| POST | `/api/exams/check-conflicts/` | Check conflicts |
| GET | `/api/exams/download/pdf/` | Download PDF |

### Exam Supervisions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/exam-supervisions/` | List/Create |
| GET/DELETE | `/api/exam-supervisions/{id}/` | Detail/Delete |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/notifications/` | List/Create |
| GET/PUT/DELETE | `/api/notifications/{id}/` | Detail |
| POST | `/api/notifications/send/` | Send notification |
| GET | `/api/notifications/user/{id}/` | User notifications |
| PATCH | `/api/notifications/{id}/mark-read/` | Mark as read |

### Dashboard & Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/student/{id}/` | Student dashboard |
| GET | `/api/dashboard/faculty/{id}/` | Faculty dashboard |
| GET | `/api/dashboard/admin/` | Admin dashboard |
| GET | `/api/analytics/attendance/` | Attendance analytics |
| GET | `/api/analytics/courses/` | Course analytics |
| GET | `/api/analytics/departments/` | Department analytics |

## Project Structure

```
university_backend/
├── manage.py
├── requirements.txt
├── .env
├── .gitignore
├── README.md
├── config/
│   ├── __init__.py
│   ├── settings.py
│   ├── urls.py
│   ├── wsgi.py
│   └── celery.py
├── apps/
│   ├── authentication/   (JWT auth, registration, login)
│   ├── users/            (Student, Faculty, Admin models)
│   ├── departments/      (Department management)
│   ├── courses/          (Course, Allocation, Enrollment)
│   ├── timetable/        (Timetable, Room, generation algorithm)
│   ├── attendance/       (Attendance tracking, reports)
│   ├── exams/            (Exam scheduling, supervision)
│   ├── notifications/    (Email, In-App notifications)
│   └── dashboard/        (Aggregated dashboards, analytics)
├── utils/
│   ├── helpers.py
│   ├── validators.py
│   ├── email.py
│   └── pdf_generator.py
└── media/
    ├── profile_pictures/
    ├── syllabus/
    └── reports/
```

## Background Tasks (Celery)

| Task | Schedule | Description |
|------|----------|-------------|
| `generate_timetable_task` | On-demand | Generate complete timetable |
| `generate_exam_schedule_task` | On-demand | Generate exam schedule |
| `send_attendance_reminders` | Daily 8:00 AM | Remind faculty to mark attendance |
| `send_weekly_attendance_reports` | Saturday 6:00 PM | Weekly reports to students |
| `check_low_attendance` | Daily 8:00 PM | Alert students with <75% attendance |
| `send_exam_notifications` | On-demand | Notify students about exams |
| `send_bulk_notifications` | On-demand | Send bulk email notifications |
| `cleanup_old_notifications` | Sunday 2:00 AM | Remove 6-month-old notifications |

## Authentication

All API endpoints (except registration and login) require JWT authentication:

```
Authorization: Bearer <access_token>
```

### User Roles & Permissions
- **Admin**: Full CRUD access to all resources
- **Faculty**: Read access + mark attendance + view own courses/students
- **Student**: Read-only access to own data (timetable, attendance, exams)

## License

MIT
