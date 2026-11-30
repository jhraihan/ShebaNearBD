from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.bookings.models import RequestPhoto


@pytest.fixture(autouse=True)
def private_media(settings, tmp_path):
    settings.PRIVATE_MEDIA_ROOT = tmp_path / "private"


def image_upload(name="leak.png", size=(2400, 1200), exif=None):
    buffer = BytesIO()
    image = Image.new("RGB", size, "skyblue")
    if exif is not None:
        image.save(buffer, format="JPEG", exif=exif)
    else:
        image.save(buffer, format="PNG")
    return SimpleUploadedFile(name, buffer.getvalue())


def photos_url(request_id):
    return f"/api/v1/service-requests/{request_id}/photos/"


def upload(client, request_id, file=None):
    return client.post(photos_url(request_id), {"photo": file or image_upload()})


def stored_image(photo_id):
    photo = RequestPhoto.objects.get(pk=photo_id)
    with photo.file.open("rb") as handle:
        return Image.open(BytesIO(handle.read()))


def test_customer_adds_a_photo_and_sees_it_on_the_request(customer_api, service_request):
    response = upload(customer_api, service_request["id"])

    assert response.status_code == 201
    detail = customer_api.get(f"/api/v1/service-requests/{service_request['id']}/").json()
    assert [photo["id"] for photo in detail["photos"]] == [response.json()["id"]]


def test_photos_are_shrunk_and_location_data_removed(customer_api, service_request):
    exif = Image.Exif()
    exif[0x8825] = {1: "N", 2: (23.0, 48.0, 0.0)}
    file = image_upload("gps.jpg", exif=exif.tobytes())

    photo_id = upload(customer_api, service_request["id"], file).json()["id"]
    image = stored_image(photo_id)

    assert image.format == "JPEG"
    assert max(image.size) == 1600
    assert 0x8825 not in image.getexif()


def test_at_most_three_photos(customer_api, service_request):
    for _ in range(3):
        assert upload(customer_api, service_request["id"]).status_code == 201

    response = upload(customer_api, service_request["id"])

    assert response.status_code == 400
    assert "photo" in response.json()["errors"]


def test_rejects_files_that_are_not_images(customer_api, service_request):
    fake = SimpleUploadedFile("virus.png", b"not an image at all")

    response = upload(customer_api, service_request["id"], fake)

    assert response.status_code == 400
    assert RequestPhoto.objects.count() == 0


def test_customer_removes_a_photo(customer_api, service_request):
    photo_id = upload(customer_api, service_request["id"]).json()["id"]

    response = customer_api.delete(f"{photos_url(service_request['id'])}{photo_id}/")

    assert response.status_code == 204
    assert not RequestPhoto.objects.exists()


def test_cannot_change_photos_once_the_request_is_cancelled(customer_api, service_request):
    customer_api.post(f"/api/v1/service-requests/{service_request['id']}/cancel/")

    assert upload(customer_api, service_request["id"]).status_code == 409


def test_other_customers_cannot_add_photos(service_request, client_for):
    from apps.accounts.models import User

    stranger = client_for(User.objects.create_user(phone="01799999999", password="x"))

    assert upload(stranger, service_request["id"]).status_code == 404


def test_booked_worker_sees_photos_on_the_booking(
    customer_api, worker_api, service_request, booking
):
    photo_id = upload(customer_api, service_request["id"]).json()["id"]

    detail = worker_api.get(f"/api/v1/bookings/{booking['id']}/").json()
    response = worker_api.get(f"/api/v1/request-photos/{photo_id}/")

    assert [photo["id"] for photo in detail["request"]["photos"]] == [photo_id]
    assert response.status_code == 200
    assert response["Content-Type"] == "image/jpeg"
    assert response["Cache-Control"] == "private, max-age=86400"
    assert b"".join(response.streaming_content).startswith(b"\xff\xd8\xff")


def test_photos_stay_private(customer_api, service_request, make_worker, client_for, api_client):
    photo_id = upload(customer_api, service_request["id"]).json()["id"]
    other_worker = client_for(make_worker("01833333333", "Other").user)
    url = f"/api/v1/request-photos/{photo_id}/"

    assert other_worker.get(url).status_code == 404
    assert api_client.get(url).status_code == 401
    assert customer_api.get(url).status_code == 200


def test_photos_have_no_public_url(customer_api, service_request):
    photo_id = upload(customer_api, service_request["id"]).json()["id"]

    with pytest.raises(ValueError):
        RequestPhoto.objects.get(pk=photo_id).file.storage.url("any")
