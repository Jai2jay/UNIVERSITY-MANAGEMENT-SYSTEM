"""
Notification views.
"""
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

from .models import Notification
from .serializers import NotificationSerializer, SendNotificationSerializer
from apps.authentication.permissions import IsAdmin, IsAdminOrReadOnly


class NotificationViewSet(viewsets.ModelViewSet):
    """Notification CRUD + send."""
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'message']
    ordering_fields = ['created_at', 'priority']

    def get_queryset(self):
        qs = super().get_queryset()
        notification_type = self.request.query_params.get('type')
        priority = self.request.query_params.get('priority')
        is_read = self.request.query_params.get('is_read')

        if notification_type:
            qs = qs.filter(notification_type=notification_type)
        if priority:
            qs = qs.filter(priority=priority)
        if is_read is not None:
            qs = qs.filter(is_read=is_read.lower() == 'true')
        return qs

    @action(detail=False, methods=['post'])
    def send(self, request):
        """Create and send a notification."""
        serializer = SendNotificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        # Get admin profile
        admin_profile = None
        try:
            admin_profile = request.user.admin_profile
        except Exception:
            pass

        notification = Notification.objects.create(
            recipient_type=data['recipient_type'],
            recipient_id=data.get('recipient_id'),
            title=data['title'],
            message=data['message'],
            notification_type=data['notification_type'],
            priority=data.get('priority', 'Medium'),
            sent_via=data.get('sent_via', 'In-App'),
            scheduled_at=data.get('scheduled_at'),
            created_by=admin_profile,
        )

        # If sending via email, trigger Celery task
        if data.get('sent_via') in ['Email', 'All']:
            from .tasks import send_bulk_notifications
            send_bulk_notifications.delay(str(notification.id))
        else:
            notification.sent_at = timezone.now()
            notification.save()

        return Response({
            'success': True,
            'message': 'Notification created successfully.',
            'data': NotificationSerializer(notification).data,
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='user/(?P<user_id>[^/.]+)')
    def user_notifications(self, request, user_id=None):
        """Get notifications for a specific user."""
        from django.db.models import Q
        notifications = Notification.objects.filter(
            Q(recipient_id=user_id) | Q(recipient_id__isnull=True)
        ).order_by('-created_at')[:50]
        serializer = NotificationSerializer(notifications, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=True, methods=['patch'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        """Mark a notification as read."""
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=['is_read', 'updated_at'])
        return Response({
            'success': True,
            'message': 'Notification marked as read.',
        })
