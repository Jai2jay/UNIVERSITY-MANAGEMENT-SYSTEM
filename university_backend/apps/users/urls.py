"""
User URL configuration.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'students', views.StudentViewSet, basename='student')
router.register(r'faculty', views.FacultyViewSet, basename='faculty')
router.register(r'admins', views.AdminViewSet, basename='admin')

urlpatterns = [
    path('', include(router.urls)),
]
