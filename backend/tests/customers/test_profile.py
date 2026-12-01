from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.catalog.models import Area

URL = "/api/v1/customers/me/"


def png():
    buffer = BytesIO()
    Image.new("RGB", (1200, 900), "orange").save(buffer, format="PNG")
    return SimpleUploadedFile("me.png", buffer.getvalue(), content_type="image/png")


@pytest.fixture(autouse=True)
def media(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path


def test_customer_sees_profile_and_stats(customer_api, booking):
    body = customer_api.get(URL).json()

    assert body["full_name"] == "Nusrat Jahan"
    assert body["phone"] == "+8801712345678"
    assert body["photo"] is None
    assert body["default_area"] is None
    assert body["stats"] == {
        "bookings": 1,
        "active": 1,
        "completed": 0,
        "reviews": 0,
        "saved_workers": 0,
    }


def test_customer_saves_and_clears_area(customer_api):
    mirpur = Area.objects.get(slug="mirpur")

    body = customer_api.patch(URL, {"default_area": mirpur.id}, format="json").json()
    assert body["default_area"] == mirpur.id
    assert body["default_area_detail"]["name_en"] == "Mirpur"

    cleared = customer_api.patch(URL, {"default_area": None}, format="json").json()
    assert cleared["default_area"] is None


def test_unknown_area_is_rejected(customer_api):
    response = customer_api.patch(URL, {"default_area": 99999}, format="json")

    assert response.status_code == 400


def test_customer_uploads_and_removes_photo(customer_api):
    body = customer_api.post(f"{URL}photo/", {"photo": png()}).json()

    assert body["photo"].endswith(".jpg")
    assert customer_api.delete(f"{URL}photo/").status_code == 204
    assert customer_api.get(URL).json()["photo"] is None


def test_profile_is_for_customers_only(worker_api, api_client):
    assert worker_api.get(URL).status_code == 403
    assert api_client.get(URL).status_code == 401
