
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser

from .models import BloodRequest
from .serializers import (
    BloodRequestSerializer,
    PublicBloodRequestSerializer,
    MyBloodRequestSerializer,
    BloodRequestStatusSerializer,
)


class BloodRequestCreateView(generics.CreateAPIView):
    queryset = BloodRequest.objects.all()
    serializer_class = BloodRequestSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class BloodRequestListView(generics.ListAPIView):
    queryset = BloodRequest.objects.all().order_by('-created_at')
    serializer_class = PublicBloodRequestSerializer
    permission_classes = [AllowAny]


class MyBloodRequestListView(generics.ListAPIView):
    serializer_class = MyBloodRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return BloodRequest.objects.filter(
            created_by=self.request.user
        ).order_by('-created_at')


class BloodRequestStatusUpdateView(generics.UpdateAPIView):
    queryset = BloodRequest.objects.all()
    serializer_class = BloodRequestStatusSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ['patch', 'head', 'options']
