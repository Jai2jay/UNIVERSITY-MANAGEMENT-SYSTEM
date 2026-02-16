from django.contrib import admin
from .models import Room, Timetable


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ('room_number', 'room_name', 'building', 'room_type', 'capacity', 'is_available')
    list_filter = ('building', 'room_type', 'is_available')
    search_fields = ('room_number', 'room_name', 'building')


@admin.register(Timetable)
class TimetableAdmin(admin.ModelAdmin):
    list_display = ('course_allocation', 'room', 'day_of_week', 'start_time', 'end_time', 'academic_year', 'semester')
    list_filter = ('day_of_week', 'academic_year', 'semester')
    search_fields = ('course_allocation__course__course_name', 'room__room_number')
