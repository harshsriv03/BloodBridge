
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),

    # Donor APIs
    path('api/donors/', include('donors.urls')),

    # Blood Request APIs
    path('api/requests/', include('requests.urls')),

    # User Authentication APIs
    path('api/accounts/', include('accounts.urls')),
]
