
from rest_framework import serializers
from .models import Donor


class DonorRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Donor
        fields = [
            'id', 'full_name', 'phone', 'blood_group',
            'city', 'address', 'is_available', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class DonorPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Donor
        fields = ['id', 'blood_group', 'city', 'is_available']
