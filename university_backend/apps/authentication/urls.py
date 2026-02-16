"""
Authentication URL configuration.
"""
from django.urls import path
from . import views

urlpatterns = [
    path('register/student/', views.register_student_view, name='register-student'),
    path('register/faculty/', views.register_faculty_view, name='register-faculty'),
    path('register/admin/', views.register_admin_view, name='register-admin'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('refresh-token/', views.refresh_token_view, name='refresh-token'),
    path('change-password/', views.change_password_view, name='change-password'),
    path('forgot-password/', views.forgot_password_view, name='forgot-password'),
    path('reset-password/', views.reset_password_view, name='reset-password'),
    path('me/', views.me_view, name='me'),
]
