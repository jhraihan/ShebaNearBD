import json

from apps.assistant.tools import run_tool

PRIVATE = ("+880", "phone", "address", "pin", "House 12")


def as_text(result):
    return json.dumps(result, ensure_ascii=False)


def test_lists_services_and_areas(customer):
    result = run_tool(customer, "list_services_and_areas", {})

    service = next(s for s in result["services"] if s["slug"] == "ac-repair")
    assert service["name_bn"]
    assert any(skill["slug"] == "ac-servicing" for skill in service["skills"])
    assert any(area["slug"] == "mirpur" for area in result["areas"])


def test_search_finds_matching_workers_best_first(customer, make_worker):
    low = make_worker("01811111111", "Low Trust", trust_score=40)
    high = make_worker("01822222222", "High Trust", trust_score=90)
    make_worker("01833333333", "Wrong Area", areas=("dhanmondi",))
    make_worker("01844444444", "Offline", availability_status="OFFLINE")

    result = run_tool(customer, "search_workers", {"category": "ac-repair", "area": "mirpur"})

    assert [w["id"] for w in result["workers"]] == [high.id, low.id]
    assert not any(word in as_text(result) for word in PRIVATE)


def test_search_skips_suspended_workers(customer, make_worker):
    hidden = make_worker("01811111111", "Hidden")
    hidden.user.is_suspended = True
    hidden.user.save()

    result = run_tool(customer, "search_workers", {"category": "ac-repair", "area": "mirpur"})

    assert result["workers"] == []


def test_get_worker_shows_public_profile_only(customer, worker):
    worker.bio = "Nine years of AC work."
    worker.save()

    result = run_tool(customer, "get_worker", {"worker_id": worker.id})

    assert result["display_name"] == "Rahim Uddin"
    assert result["bio_written_by_worker"] == "Nine years of AC work."
    assert result["skills"][0]["slug"] == "ac-servicing"
    assert not any(word in as_text(result) for word in PRIVATE)


def test_unknown_worker_and_bad_input(customer):
    assert run_tool(customer, "get_worker", {"worker_id": 99999}) == {
        "error": "No worker with this id."
    }
    assert "error" in run_tool(customer, "get_worker", {"nope": 1})
    assert "error" in run_tool(customer, "delete_everything", {})


def test_explain_trust_score(customer, worker):
    result = run_tool(customer, "explain_trust_score", {"worker_id": worker.id})

    assert result["worker"] == "Rahim Uddin"
    assert "breakdown" in result


def test_my_bookings_shows_only_own_bookings_without_contact(
    customer, worker, booking, client_for, make_worker
):
    from apps.accounts.models import User

    mine = run_tool(customer, "my_bookings", {"scope": "active"})
    for_worker = run_tool(worker.user, "my_bookings", {})
    stranger = User.objects.create_user(phone="01799999999", password="x")

    assert mine["bookings"][0]["booking_id"] == booking["id"]
    assert mine["bookings"][0]["other_person"] == "Rahim Uddin"
    assert for_worker["bookings"][0]["you_are"] == "worker"
    assert for_worker["bookings"][0]["other_person"] == "Nusrat"
    assert run_tool(stranger, "my_bookings", {})["bookings"] == []
    assert run_tool(customer, "my_bookings", {"scope": "past"})["bookings"] == []
    assert not any(word in as_text(mine) for word in PRIVATE)
