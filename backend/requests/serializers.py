
from rest_framework import serializers
from .models import BloodRequest


class BloodRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodRequest
        fields = [
            'id',
            'patient_name',
            'contact_number',
            'blood_group',
            'units_required',
            'city',
            'hospital_name',
            'hospital_address',
            'urgency',
            'status',
            'created_at',
        ]
        read_only_fields = ['id', 'status', 'created_at']

    def validate_units_required(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "At least 1 unit is required."
            )
        return value


class PublicBloodRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodRequest
        fields = [
            'id',
            'blood_group',
            'units_required',
            'city',
            'hospital_name',
            'urgency',
            'status',
            'created_at',
        ]


class MyBloodRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodRequest
        fields = [
            'id',
            'patient_name',
            'blood_group',
            'units_required',
            'city',
            'hospital_name',
            'urgency',
            'status',
            'created_at',
        ]


class BloodRequestStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodRequest
        fields = ['status']
