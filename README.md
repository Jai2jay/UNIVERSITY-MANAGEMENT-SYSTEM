University Management System

Complete full-stack university management application.

## 🚀 Quick Setup

### Prerequisites
- Python 3.8+
- Node.js 16+
- PostgreSQL

### Backend Setup
```bash
cd university_backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

### Frontend Setup
```bash
cd university-frontend
npm install
npm start
```

### Test Accounts
- Admin: admin@university.edu / password123
- Faculty: faculty@university.edu / password123
- Student: student@university.edu / password123

### Access
- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/api/docs/

## 📦 Features
✅ Timetable Generation
✅ Attendance Tracking
✅ Exam Scheduling
✅ CSV Bulk Upload
✅ Role-based Access
✅ Analytics Dashboard

## 🛠️ Tech Stack
**Backend:** Django, PostgreSQL, RabbitMQ, Celery
**Frontend:** React 19, Material-UI 7
```
