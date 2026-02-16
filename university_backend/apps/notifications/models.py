"""
Notification model for the University Management System.
"""
import uuid
from django.db import models

RECIPIENT_TYPE_CHOICES = (
    ('Student', 'Student'),
    ('Faculty', 'Faculty'),
    ('Admin', 'Admin'),
    ('All', 'All'),
)

NOTIFICATION_TYPE_CHOICES = (
    ('Exam', 'Exam'),
    ('Timetable', 'Timetable'),
    ('Attendance', 'Attendance'),
    ('General', 'General'),
)

PRIORITY_CHOICES = (
    ('Low', 'Low'),
    ('Medium', 'Medium'),
    ('High', 'High'),
)

SENT_VIA_CHOICES = (
    ('Email', 'Email'),
    ('SMS', 'SMS'),
    ('In-App', 'In-App'),
    ('All', 'All'),
)


class Notification(models.Model):
    """Notification model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient_type = models.CharField(max_length=10, choices=RECIPIENT_TYPE_CHOICES)
    recipient_id = models.UUIDField(blank=True, null=True)
    title = models.CharField(max_length=200)
    message = models.TextField()
    notification_type = models.CharField(max_length=15, choices=NOTIFICATION_TYPE_CHOICES)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='Medium')
    is_read = models.BooleanField(default=False)
    sent_via = models.CharField(max_length=10, choices=SENT_VIA_CHOICES, default='In-App')
    scheduled_at = models.DateTimeField(blank=True, null=True)
    sent_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        'users.AdminProfile', on_delete=models.SET_NULL,
        related_name='created_notifications', blank=True, null=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.notification_type} - {self.priority})"
