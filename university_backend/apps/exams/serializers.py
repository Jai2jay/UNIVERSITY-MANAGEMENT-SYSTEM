"""
Exam serializers.
"""
from rest_framework import serializers
from .models import Exam, ExamSupervision


class ExamListSerializer(serializers.ModelSerializer):
    """Lightweight exam serializer."""
    course_code = serializers.CharField(source='course.course_code', read_only=True)
    course_name = serializers.CharField(source='course.course_name', read_only=True)
    room_number = serializers.CharField(source='room.room_number', read_only=True)

    class Meta:
        model = Exam
        fields = [
            'id', 'exam_name', 'exam_type', 'course', 'course_code',
            'course_name', 'exam_date', 'start_time', 'end_time',
            'duration_minutes', 'room', 'room_number', 'total_marks',
            'is_active'
        ]


class ExamDetailSerializer(serializers.ModelSerializer):
    """Full exam serializer."""
    course_code = serializers.CharField(source='course.course_code', read_only=True)
    course_name = serializers.CharField(source='course.course_name', read_only=True)
    room_number = serializers.CharField(source='room.room_number', read_only=True)
    room_name = serializers.CharField(source='room.room_name', read_only=True)
    supervisors = serializers.SerializerMethodField()

    class Meta:
        model = Exam
        fields = [
            'id', 'exam_name', 'exam_type', 'course', 'course_code',
            'course_name', 'academic_year', 'semester',
            'exam_date', 'start_time', 'end_time', 'duration_minutes',
            'room', 'room_number', 'room_name', 'total_marks',
            'instructions', 'supervisors', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_supervisors(self, obj):
        return [
            {
                'id': str(s.id),
                'faculty_name': s.faculty.user.full_name,
                'role': s.supervision_role,
            }
            for s in obj.supervisions.all()
        ]

    def validate(self, data):
        start_time = data.get('start_time')
        end_time = data.get('end_time')
        if start_time and end_time and start_time >= end_time:
            raise serializers.ValidationError('Start time must be before end time.')
        return data


class ExamCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating exams."""

    class Meta:
        model = Exam
        fields = [
            'exam_name', 'exam_type', 'course', 'academic_year', 'semester',
            'exam_date', 'start_time', 'end_time', 'duration_minutes',
            'room', 'total_marks', 'instructions'
        ]

    def validate(self, data):
        if data.get('start_time') and data.get('end_time'):
            if data['start_time'] >= data['end_time']:
                raise serializers.ValidationError('Start time must be before end time.')

        # Check room conflict
        room = data.get('room')
        exam_date = data.get('exam_date')
        start_time = data.get('start_time')
        end_time = data.get('end_time')

        if all([room, exam_date, start_time, end_time]):
            conflicts = Exam.objects.filter(
                room=room, exam_date=exam_date, is_active=True,
                start_time__lt=end_time, end_time__gt=start_time
            )
            if self.instance:
                conflicts = conflicts.exclude(pk=self.instance.pk)
            if conflicts.exists():
                raise serializers.ValidationError(
                    f'Room {room.room_number} is already booked for an exam at this time.'
                )
        return data


class ExamSupervisionSerializer(serializers.ModelSerializer):
    """Exam supervision serializer."""
    exam_name = serializers.CharField(source='exam.exam_name', read_only=True)
    faculty_name = serializers.SerializerMethodField()

    class Meta:
        model = ExamSupervision
        fields = [
            'id', 'exam', 'exam_name', 'faculty', 'faculty_name',
            'supervision_role', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_faculty_name(self, obj):
        return obj.faculty.user.full_name


class GenerateExamScheduleSerializer(serializers.Serializer):
    """Serializer for exam schedule generation."""
    academic_year = serializers.CharField(max_length=20)
    semester = serializers.ChoiceField(choices=['Fall', 'Spring', 'Summer'])
    exam_type = serializers.ChoiceField(choices=['Mid-Term', 'End-Term', 'Quiz', 'Assignment'])
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    time_slots = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=['09:00-12:00', '14:00-17:00']
    )

    def validate(self, data):
        if data['start_date'] >= data['end_date']:
            raise serializers.ValidationError('Start date must be before end date.')
        return data
