import pytest

from apps.workers.models import FavouriteWorker

LIST_URL = "/api/v1/workers/favourites/"


@pytest.fixture
def worker(make_worker):
    return make_worker("01812345678", "Rahim Uddin", skills=("ac-servicing",), areas=("mirpur",))


def favourite_url(worker):
    return f"/api/v1/workers/{worker.id}/favourite/"


def test_customer_saves_and_lists_a_worker(customer_api, customer, worker):
    assert customer_api.put(favourite_url(worker)).status_code == 204
    assert customer_api.put(favourite_url(worker)).status_code == 204

    body = customer_api.get(LIST_URL).json()

    assert FavouriteWorker.objects.filter(customer=customer).count() == 1
    assert [item["id"] for item in body["results"]] == [worker.id]
    assert body["results"][0]["is_favourite"] is True


def test_latest_saved_worker_comes_first(customer_api, worker, make_worker):
    other = make_worker("01822222222", "Karim Mia", skills=("ac-servicing",), areas=("mirpur",))
    customer_api.put(favourite_url(worker))
    customer_api.put(favourite_url(other))

    body = customer_api.get(LIST_URL).json()

    assert [item["id"] for item in body["results"]] == [other.id, worker.id]


def test_customer_removes_a_worker(customer_api, worker):
    customer_api.put(favourite_url(worker))

    assert customer_api.delete(favourite_url(worker)).status_code == 204
    assert customer_api.delete(favourite_url(worker)).status_code == 204
    assert customer_api.get(LIST_URL).json()["results"] == []


def test_search_and_profile_show_the_saved_flag(customer_api, api_client, worker):
    customer_api.put(favourite_url(worker))

    listed = customer_api.get("/api/v1/workers/").json()["results"]
    detail = customer_api.get(f"/api/v1/workers/{worker.id}/").json()
    anonymous = api_client.get(f"/api/v1/workers/{worker.id}/").json()

    assert listed[0]["is_favourite"] is True
    assert detail["is_favourite"] is True
    assert anonymous["is_favourite"] is False


def test_favourites_are_private_to_each_customer(customer_api, worker, client_for):
    from apps.accounts.models import User

    other = client_for(User.objects.create_user(phone="01799999999", password="x", full_name="B"))
    customer_api.put(favourite_url(worker))

    assert other.get(LIST_URL).json()["results"] == []
    assert other.get(f"/api/v1/workers/{worker.id}/").json()["is_favourite"] is False


def test_suspended_worker_is_hidden_and_cannot_be_saved(customer_api, worker):
    customer_api.put(favourite_url(worker))
    worker.user.is_suspended = True
    worker.user.save()

    assert customer_api.get(LIST_URL).json()["results"] == []
    assert customer_api.put(favourite_url(worker)).status_code == 404
    assert customer_api.delete(favourite_url(worker)).status_code == 204


@pytest.mark.parametrize("signed_in", [True, False])
def test_only_customers_can_save(client_for, api_client, worker, make_worker, signed_in):
    client = client_for(make_worker("01833333333", "Other").user) if signed_in else api_client

    assert client.put(favourite_url(worker)).status_code in (401, 403)
    assert client.get(LIST_URL).status_code in (401, 403)
