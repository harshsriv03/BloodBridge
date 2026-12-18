
from django.urls import path
from .views import (
    BloodRequestCreateView,
    BloodRequestListView,
    MyBloodRequestListView,
    BloodRequestStatusUpdateView,
)

urlpatterns = [
    path('create/', BloodRequestCreateView.as_view(), name='request-create'),
    path('list/', BloodRequestListView.as_view(), name='request-list'),
    path('my-requests/', MyBloodRequestListView.as_view(), name='my-requests'),
    path(
        'update-status/<int:pk>/',
        BloodRequestStatusUpdateView.as_view(),
        name='request-status-update'
    ),
]
