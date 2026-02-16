# Bulk Upload & Automation Features

## Overview
Admin users can now save significant time with bulk upload, auto-generation, cloning, and batch operations.

## Features Implemented

### 1. Bulk Upload (CSV/Excel)
Upload multiple records at once using CSV or Excel files.

**Available Endpoints:**
- `POST /api/students/bulk-upload/` - Upload students
- `POST /api/faculty/bulk-upload/` - Upload faculty
- `POST /api/departments/bulk-upload/` - Upload departments
- `POST /api/courses/bulk-upload/` - Upload courses
- `POST /api/rooms/bulk-upload/` - Upload rooms
- `POST /api/timetable/bulk-upload/` - Upload timetable

**How to Use:**
1. Download CSV template from `/templates/csv_samples/`
2. Fill in the data (one row per record)
3. Send POST request with file in `multipart/form-data`
4. Response includes success count and any errors

**Example (cURL):**
```bash
curl -X POST http://localhost:8000/api/students/bulk-upload/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@students.csv"
```

### 2. Auto-Generation
IDs are automatically generated when creating records:
- **Student IDs**: STD00001, STD00002, STD00003...
- **Faculty IDs**: FAC00001, FAC00002, FAC00003...
- **Default Passwords**: student123 / faculty123 (users must change on first login)

### 3. Batch Operations

**Promote Students in Bulk:**
```bash
POST /api/students/promote-batch/
{
  "year": 1,
  "department_id": "dept-uuid-here"
}
```
- Promotes all Year 1 students to Year 2
- Graduates Year 4 students (sets is_active=False)
- Optionally filter by department

### 4. Clone Timetable
Copy entire timetable from previous semester:

```bash
POST /api/timetable/clone/
{
  "source_academic_year": "2023-2024",
  "source_semester": "Fall",
  "target_academic_year": "2024-2025",
  "target_semester": "Fall"
}
```

### 5. Smart Availability Check
Get available rooms for specific time slots:

```bash
GET /api/rooms/available/?day=Monday&start_time=09:00&end_time=10:30&min_capacity=30
```

## CSV Templates

Located in `/templates/csv_samples/`:

1. **students_template.csv**
   - Columns: first_name, last_name, email, phone_number, date_of_birth, gender, department_code, year, section, enrollment_date

2. **faculty_template.csv**
   - Columns: first_name, last_name, email, phone_number, date_of_birth, gender, department_code, specialization, qualification, experience_years, joining_date

3. **departments_template.csv**
   - Columns: department_code, department_name, building, established_year, description

4. **courses_template.csv**
   - Columns: course_code, course_name, credits, department_code, semester, course_type, description

5. **rooms_template.csv**
   - Columns: room_number, room_name, building, floor, capacity, room_type, has_projector, has_ac

6. **timetable_template.csv**
   - Columns: course_code, faculty_id, room_number, day_of_week, start_time, end_time, academic_year, semester

## Error Handling

All bulk upload endpoints return:
```json
{
  "success": true,
  "message": "Successfully created 150 students",
  "created_count": 150,
  "errors": [
    "Row 25: Department 'XYZ' not found",
    "Row 67: Email already exists"
  ]
}
```

- Successfully created records are saved
- Failed rows are skipped and reported
- Process continues even if some rows fail

## Requirements

```
pandas==2.3.2
openpyxl==3.1.5
```

Already added to requirements.txt.

## Time Savings

**Before:**
- Manually entering 100 students: ~3-4 hours
- Creating timetable: 2-3 hours
- Promoting students: ~30 minutes

**After:**
- Bulk upload 100 students: ~2 minutes
- Clone timetable: ~10 seconds
- Batch promote: ~2 seconds

**Total time saved: ~5-6 hours per semester!**
