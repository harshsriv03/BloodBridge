from django.urls import path
from .views import DonorRegistrationView, DonorListView

urlpatterns = [
    path('register/', DonorRegistrationView.as_view(), name='donor-register'),
    path('list/', DonorListView.as_view(), name='donor-list'),
]