"""
Celery configuration for University Management System.
"""
import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('university_backend')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()

# Periodic tasks
app.conf.beat_schedule = {
    'daily-attendance-reminder': {
        'task': 'apps.attendance.tasks.send_attendance_reminders',
        'schedule': crontab(hour=8, minute=0, day_of_week='1-6'),
    },
    'weekly-attendance-reports': {
        'task': 'apps.attendance.tasks.send_weekly_attendance_reports',
        'schedule': crontab(hour=18, minute=0, day_of_week='saturday'),
    },
    'check-low-attendance': {
        'task': 'apps.attendance.tasks.check_low_attendance',
        'schedule': crontab(hour=20, minute=0, day_of_week='1-6'),
    },
    'cleanup-old-notifications': {
        'task': 'apps.notifications.tasks.cleanup_old_notifications',
        'schedule': crontab(hour=2, minute=0, day_of_week='sunday'),
    },
}


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f'Request: {self.request!r}')
