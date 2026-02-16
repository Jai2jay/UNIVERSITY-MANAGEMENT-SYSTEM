"""
Notification serializers.
"""
from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Notification serializer."""
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            'id', 'recipient_type', 'recipient_id', 'title', 'message',
            'notification_type', 'priority', 'is_read', 'sent_via',
            'scheduled_at', 'sent_at', 'created_by', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'sent_at', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.user.full_name
        return None


class SendNotificationSerializer(serializers.Serializer):
    """Serializer for sending notifications."""
    recipient_type = serializers.ChoiceField(choices=['Student', 'Faculty', 'Admin', 'All'])
    recipient_id = serializers.UUIDField(required=False, allow_null=True)
    title = serializers.CharField(max_length=200)
    message = serializers.CharField()
    notification_type = serializers.ChoiceField(
        choices=['Exam', 'Timetable', 'Attendance', 'General']
    )
    priority = serializers.ChoiceField(choices=['Low', 'Medium', 'High'], default='Medium')
    sent_via = serializers.ChoiceField(
        choices=['Email', 'SMS', 'In-App', 'All'], default='In-App'
    )
    scheduled_at = serializers.DateTimeField(required=False, allow_null=True)
