"""
Timetable serializers.
"""
from rest_framework import serializers
from .models import Room, Timetable


class RoomSerializer(serializers.ModelSerializer):
    """Room serializer."""

    class Meta:
        model = Room
        fields = [
            'id', 'room_number', 'room_name', 'building', 'room_type',
            'capacity', 'floor', 'has_projector', 'has_ac',
            'has_computers', 'number_of_computers', 'is_available',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class TimetableSerializer(serializers.ModelSerializer):
    """Timetable serializer."""
    course_code = serializers.CharField(
        source='course_allocation.course.course_code', read_only=True
    )
    course_name = serializers.CharField(
        source='course_allocation.course.course_name', read_only=True
    )
    course_type = serializers.CharField(
        source='course_allocation.course.course_type', read_only=True
    )
    faculty_name = serializers.SerializerMethodField()
    room_number = serializers.CharField(source='room.room_number', read_only=True)
    room_name = serializers.CharField(source='room.room_name', read_only=True)
    section = serializers.CharField(source='course_allocation.section', read_only=True)
    year = serializers.IntegerField(source='course_allocation.year', read_only=True)

    class Meta:
        model = Timetable
        fields = [
            'id', 'course_allocation', 'course_code', 'course_name',
            'course_type', 'faculty_name', 'room', 'room_number',
            'room_name', 'day_of_week', 'start_time', 'end_time',
            'academic_year', 'semester', 'section', 'year',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_faculty_name(self, obj):
        return obj.course_allocation.faculty.user.full_name

    def validate(self, data):
        start_time = data.get('start_time')
        end_time = data.get('end_time')
        if start_time and end_time and start_time >= end_time:
            raise serializers.ValidationError('Start time must be before end time.')

        # Check for room conflicts
        room = data.get('room')
        day = data.get('day_of_week')
        academic_year = data.get('academic_year')
        semester = data.get('semester')

        if all([room, day, start_time, end_time, academic_year, semester]):
            conflicts = Timetable.objects.filter(
                room=room, day_of_week=day,
                academic_year=academic_year, semester=semester,
                is_active=True,
                start_time__lt=end_time,
                end_time__gt=start_time
            )
            if self.instance:
                conflicts = conflicts.exclude(pk=self.instance.pk)
            if conflicts.exists():
                raise serializers.ValidationError(
                    f'Room {room.room_number} is already occupied at this time.'
                )

            # Check faculty conflicts
            course_allocation = data.get('course_allocation')
            if course_allocation:
                faculty = course_allocation.faculty
                faculty_conflicts = Timetable.objects.filter(
                    course_allocation__faculty=faculty,
                    day_of_week=day,
                    academic_year=academic_year, semester=semester,
                    is_active=True,
                    start_time__lt=end_time,
                    end_time__gt=start_time
                )
                if self.instance:
                    faculty_conflicts = faculty_conflicts.exclude(pk=self.instance.pk)
                if faculty_conflicts.exists():
                    raise serializers.ValidationError(
                        f'Faculty {faculty.user.full_name} has a conflict at this time.'
                    )

                # Check student group conflicts
                year = course_allocation.year
                section = course_allocation.section
                if section:
                    student_group_conflicts = Timetable.objects.filter(
                        course_allocation__year=year,
                        course_allocation__section=section,
                        day_of_week=day,
                        academic_year=academic_year, semester=semester,
                        is_active=True,
                        start_time__lt=end_time,
                        end_time__gt=start_time
                    )
                    if self.instance:
                        student_group_conflicts = student_group_conflicts.exclude(pk=self.instance.pk)
                    if student_group_conflicts.exists():
                        raise serializers.ValidationError(
                            f'Student group Year {year} Section {section} has a conflict at this time.'
                        )

        return data


class TimetableGenerateSerializer(serializers.Serializer):
    """Serializer for timetable generation request."""
    academic_year = serializers.CharField(max_length=20)
    semester = serializers.ChoiceField(choices=['Fall', 'Spring', 'Summer'])
    time_slots = serializers.ListField(
        child=serializers.DictField(child=serializers.CharField()),
        required=False
    )
    working_days = serializers.ListField(
        child=serializers.ChoiceField(choices=[
            'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
        ]),
        required=False,
        default=['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
    )


class ConflictCheckSerializer(serializers.Serializer):
    """Serializer for conflict checking."""
    course_allocation = serializers.UUIDField()
    room = serializers.UUIDField()
    day_of_week = serializers.ChoiceField(choices=[
        'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
    ])
    start_time = serializers.TimeField()
    end_time = serializers.TimeField()
    academic_year = serializers.CharField(max_length=20)
    semester = serializers.ChoiceField(choices=['Fall', 'Spring', 'Summer'])
