"""
PDF generation utilities for the University Management System.
"""
import io
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT
import logging

logger = logging.getLogger(__name__)

DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']


def generate_timetable_pdf(timetable_data, academic_year, semester, title="Timetable"):
    """
    Generate a timetable PDF.

    Args:
        timetable_data: List of timetable entries with day, time, course, room, faculty info
        academic_year: e.g., "2024-2025"
        semester: e.g., "Fall"
        title: Title for the timetable

    Returns:
        BytesIO buffer containing the PDF
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=0.5 * inch)
    styles = getSampleStyleSheet()
    elements = []

    # Title
    title_style = ParagraphStyle(
        'CustomTitle', parent=styles['Title'], fontSize=18,
        spaceAfter=12, alignment=TA_CENTER
    )
    elements.append(Paragraph(f"{title}", title_style))
    elements.append(Paragraph(
        f"Academic Year: {academic_year} | Semester: {semester}",
        ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=12,
                       alignment=TA_CENTER, spaceAfter=20)
    ))

    # Extract unique time slots
    time_slots = sorted(set(
        (entry['start_time'], entry['end_time']) for entry in timetable_data
    ))

    # Build table header
    header = ['Day'] + [f"{s}-{e}" for s, e in time_slots]
    table_data = [header]

    # Build table rows
    for day in DAYS:
        row = [day]
        for start, end in time_slots:
            cell_entries = [
                entry for entry in timetable_data
                if entry['day'] == day and entry['start_time'] == start
            ]
            if cell_entries:
                entry = cell_entries[0]
                cell_text = f"{entry['course_code']}\n{entry['room']}\n{entry.get('faculty', '')}"
            else:
                cell_text = ''
            row.append(cell_text)
        table_data.append(row)

    # Create table
    col_widths = [1.2 * inch] + [1.5 * inch] * len(time_slots)
    table = Table(table_data, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2C3E50')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (0, -1), colors.HexColor('#ECF0F1')),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (1, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
    ]))

    elements.append(table)
    elements.append(Spacer(1, 20))
    elements.append(Paragraph(
        f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        styles['Normal']
    ))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_exam_schedule_pdf(exam_data, academic_year, semester, exam_type):
    """
    Generate an exam schedule PDF.

    Args:
        exam_data: List of exam entries
        academic_year: e.g., "2024-2025"
        semester: e.g., "Fall"
        exam_type: e.g., "Mid-Term"

    Returns:
        BytesIO buffer containing the PDF
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5 * inch)
    styles = getSampleStyleSheet()
    elements = []

    # Title
    title_style = ParagraphStyle(
        'CustomTitle', parent=styles['Title'], fontSize=18,
        spaceAfter=12, alignment=TA_CENTER
    )
    elements.append(Paragraph(f"{exam_type} Examination Schedule", title_style))
    elements.append(Paragraph(
        f"Academic Year: {academic_year} | Semester: {semester}",
        ParagraphStyle('sub', parent=styles['Normal'], fontSize=12,
                       alignment=TA_CENTER, spaceAfter=20)
    ))

    # Table
    header = ['Date', 'Time', 'Course Code', 'Course Name', 'Room', 'Duration']
    table_data = [header]

    for exam in sorted(exam_data, key=lambda x: (x['date'], x['start_time'])):
        table_data.append([
            exam['date'],
            f"{exam['start_time']} - {exam['end_time']}",
            exam['course_code'],
            exam['course_name'],
            exam['room'],
            f"{exam['duration']} min",
        ])

    table = Table(table_data, colWidths=[1.1*inch, 1.2*inch, 1*inch, 2*inch, 0.8*inch, 0.8*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2C3E50')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
    ]))

    elements.append(table)
    elements.append(Spacer(1, 20))
    elements.append(Paragraph(
        f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        styles['Normal']
    ))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_attendance_report_pdf(attendance_data, student_info, academic_year, semester):
    """
    Generate an attendance report PDF for a student.

    Args:
        attendance_data: List of course attendance summaries
        student_info: Dict with student details
        academic_year: e.g., "2024-2025"
        semester: e.g., "Fall"

    Returns:
        BytesIO buffer containing the PDF
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5 * inch)
    styles = getSampleStyleSheet()
    elements = []

    # Title
    title_style = ParagraphStyle(
        'CustomTitle', parent=styles['Title'], fontSize=18,
        spaceAfter=12, alignment=TA_CENTER
    )
    elements.append(Paragraph("Attendance Report", title_style))
    elements.append(Paragraph(
        f"Academic Year: {academic_year} | Semester: {semester}",
        ParagraphStyle('sub', parent=styles['Normal'], fontSize=12,
                       alignment=TA_CENTER, spaceAfter=20)
    ))

    # Student info
    info_style = ParagraphStyle('info', parent=styles['Normal'], fontSize=11, spaceAfter=4)
    elements.append(Paragraph(f"<b>Name:</b> {student_info['name']}", info_style))
    elements.append(Paragraph(f"<b>Student ID:</b> {student_info['student_id']}", info_style))
    elements.append(Paragraph(f"<b>Department:</b> {student_info['department']}", info_style))
    elements.append(Paragraph(
        f"<b>Year:</b> {student_info['year']} | <b>Section:</b> {student_info['section']}",
        info_style
    ))
    elements.append(Spacer(1, 15))

    # Attendance table
    header = ['Course Code', 'Course Name', 'Total Classes', 'Attended', 'Percentage', 'Status']
    table_data = [header]

    for course in attendance_data:
        pct = course['percentage']
        st = 'Good' if pct >= 75 else 'Warning'
        table_data.append([
            course['course_code'],
            course['course_name'],
            str(course['total_classes']),
            str(course['attended']),
            f"{pct:.1f}%",
            st,
        ])

    table = Table(table_data, colWidths=[1*inch, 2*inch, 1*inch, 1*inch, 1*inch, 0.8*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2C3E50')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
    ]))

    elements.append(table)
    elements.append(Spacer(1, 20))

    # Overall
    overall = sum(c['attended'] for c in attendance_data)
    total = sum(c['total_classes'] for c in attendance_data)
    overall_pct = (overall / total * 100) if total > 0 else 0
    elements.append(Paragraph(
        f"<b>Overall Attendance: {overall_pct:.1f}%</b>",
        ParagraphStyle('overall', parent=styles['Normal'], fontSize=12, spaceAfter=10)
    ))
    elements.append(Paragraph(
        f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        styles['Normal']
    ))

    doc.build(elements)
    buffer.seek(0)
    return buffer
