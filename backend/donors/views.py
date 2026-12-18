
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import Donor
from .serializers import (
    DonorRegistrationSerializer,
    DonorPublicSerializer,
)


class DonorRegistrationView(generics.CreateAPIView):
    queryset = Donor.objects.all()
    serializer_class = DonorRegistrationSerializer
    permission_classes = [AllowAny]


class DonorListView(generics.ListAPIView):
    serializer_class = DonorPublicSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Donor.objects.filter(is_available=True)

        blood_group = self.request.query_params.get('blood_group')
        city = self.request.query_params.get('city')

        if blood_group:
            queryset = queryset.filter(blood_group__iexact=blood_group.strip())

        if city:
            queryset = queryset.filter(city__icontains=city.strip())

        return queryset.order_by('-created_at')
