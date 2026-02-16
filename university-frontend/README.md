# University Management System - Frontend

A React-based frontend for the University Management + Timetable Scheduler system, connecting to a Django REST API backend.

## Tech Stack

- **React 18** with React Router v6
- **Material UI v5** for UI components
- **Axios** for HTTP requests with JWT interceptors
- **Recharts** for data visualization
- **React Hook Form** for form handling
- **React Toastify** for notifications
- **date-fns** for date formatting

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- Backend running at `http://localhost:8000`

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm start
```

The app runs on [http://localhost:3000](http://localhost:3000).

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
REACT_APP_API_URL=http://localhost:8000/api
REACT_APP_NAME=University Management System
```

### Production Build

```bash
npm run build
```

## Project Structure

```
src/
├── api/           # Axios instance & API service modules
├── components/    # Reusable UI components
│   ├── common/    # Layout, Navbar, Sidebar, DataTable, Modal, etc.
│   ├── auth/      # Login, Register, Forgot/Reset Password forms
│   ├── dashboard/ # Dashboard widgets (TodayClass, Attendance, Exams, Notifications)
│   ├── timetable/ # Weekly/Daily views, filters
│   ├── attendance/# Table, charts, statistics
│   └── exams/     # Schedule view, exam cards, countdown
├── context/       # React Context providers (Auth, Theme, Notifications)
├── hooks/         # Custom hooks (useAuth, useApi, usePagination, useDebounce)
├── pages/         # Route-level page components
│   ├── auth/      # Login, Register, Forgot/Reset Password pages
│   ├── student/   # Student dashboard, profile, timetable, attendance, courses, exams, notifications
│   ├── faculty/   # Faculty dashboard, profile, courses, mark attendance, students, exams
│   └── admin/     # Admin dashboard, CRUD management, timetable generation, exam scheduling, analytics
├── utils/         # Constants, formatters, helpers, validators, storage utilities
└── styles/        # Global CSS, variables, MUI theme
```

## Features

### Authentication
- JWT-based login with automatic token refresh
- Role-based routing (Student, Faculty, Admin)
- Protected routes with role checking

### Student Portal
- Dashboard with today's classes, attendance summary, upcoming exams
- Weekly/daily timetable views
- Course-wise attendance tracking with charts
- Course enrollment
- Exam schedule with countdown
- Notifications

### Faculty Portal
- Teaching schedule dashboard
- Mark attendance for courses (Present/Absent/Late/Excused)
- View students and their attendance
- Exam supervision schedule

### Admin Panel
- System analytics dashboard
- CRUD management for Students, Faculty, Departments, Courses, Rooms
- Course-to-faculty allocation (single and bulk)
- Automated timetable generation
- Exam schedule generation
- Attendance and department analytics with charts

## API Integration

All API calls go through `src/api/axiosConfig.js` which:
- Attaches JWT tokens to every request
- Automatically refreshes expired tokens
- Redirects to login on auth failure
- Displays toast notifications on errors

## Custom Hooks

| Hook | Purpose |
|------|---------|
| `useAuth` | Access auth context (user, login, logout, register) |
| `useApi` | Wrap any async API call with loading/error/data state |
| `usePagination` | Client-side pagination for card/list layouts |
| `useDebounce` | Debounce a rapidly changing value (used in DataTable search) |

## Troubleshooting

### CORS Errors
Ensure the Django backend has `django-cors-headers` installed and configured:
```python
CORS_ALLOWED_ORIGINS = ["http://localhost:3000"]
CORS_ALLOW_CREDENTIALS = True
```

### API Connection Refused
1. Verify the backend is running: `python manage.py runserver`
2. Check `.env` has the correct `REACT_APP_API_URL`
3. Ensure PostgreSQL is running and migrations are applied

### "Token refresh failed" Loop
Clear browser localStorage and log in again:
```javascript
localStorage.clear();
```

### Build Warnings
Run `npm run build` — should compile with zero warnings. If warnings appear after edits, check for unused imports or missing `useEffect` dependencies.

### Blank Page After Login
Ensure the backend returns `user_type` in the login response (`student`, `faculty`, or `admin`). The frontend uses this to redirect to the correct dashboard.
