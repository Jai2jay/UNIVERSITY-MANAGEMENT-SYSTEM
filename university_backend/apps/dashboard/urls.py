"""
Dashboard URL configuration.
"""
from django.urls import path
from . import views

urlpatterns = [
    path('dashboard/student/<uuid:student_id>/', views.student_dashboard, name='student-dashboard'),
    path('dashboard/faculty/<uuid:faculty_id>/', views.faculty_dashboard, name='faculty-dashboard'),
    path('dashboard/admin/', views.admin_dashboard, name='admin-dashboard'),
    path('analytics/attendance/', views.analytics_attendance, name='analytics-attendance'),
    path('analytics/courses/', views.analytics_courses, name='analytics-courses'),
    path('analytics/departments/', views.analytics_departments, name='analytics-departments'),
]
