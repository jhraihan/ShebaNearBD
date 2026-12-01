from django.db.models import Min, Q

from apps.accounts.models import CustomerProfile
from apps.bookings.models import Booking
from apps.catalog.models import Area, ServiceCategory
from apps.trust.services import latest_breakdown
from apps.workers.models import WorkerProfile
from apps.workers.services import is_setup_complete

MAX_WORKERS = 5
MAX_BOOKINGS = 5
BIO_LIMIT = 300


def _tool(name, description, properties=None, required=()):
    return {
        "type": "custom",
        "name": name,
        "description": description,
        "input_schema": {
            "type": "object",
            "properties": properties or {},
            "required": list(required),
        },
    }


WORKER_ID = {"worker_id": {"type": "integer", "description": "Worker id from search_workers"}}

TOOL_DEFINITIONS = [
    _tool(
        "list_services_and_areas",
        "List every service category with its skills, and every area of Dhaka we cover. Each "
        "item has a slug plus English and Bengali names. Call this to turn what the user said "
        "into slugs before searching for workers.",
    ),
    _tool(
        "search_workers",
        "Find workers who offer a service, best trust score first. Returns at most 5 workers "
        "with trust score, rating, visit charge, starting price and availability. No contact "
        "details. The area is optional: leave it out when the user has not said it, and the "
        "user's saved area is used, or workers from all areas are returned.",
        {
            "category": {"type": "string", "description": "Service category slug, e.g. ac-repair"},
            "area": {"type": "string", "description": "Optional area slug, e.g. mirpur"},
            "skill": {"type": "string", "description": "Optional skill slug to narrow the search"},
            "available_now": {
                "type": "boolean",
                "description": "Only workers who are taking jobs right now",
            },
        },
        ("category",),
    ),
    _tool(
        "get_worker",
        "Get one worker's public profile: skills with starting prices, areas, experience, "
        "verification and job counts. The bio is written by the worker.",
        WORKER_ID,
        ("worker_id",),
    ),
    _tool(
        "explain_trust_score",
        "Get the parts that make up a worker's trust score (0-100) so you can explain it.",
        WORKER_ID,
        ("worker_id",),
    ),
    _tool(
        "my_bookings",
        "List the signed-in user's own bookings (as a customer or as a worker): service, date, "
        "time slot, status and the other person's first name. No phone numbers or addresses.",
        {
            "scope": {
                "type": "string",
                "enum": ["active", "past"],
                "description": "active = not finished yet; past = finished or cancelled",
            }
        },
    ),
]


def _names(item):
    return {"slug": item.slug, "name_en": item.name_en, "name_bn": item.name_bn}


def list_services_and_areas(user):
    categories = ServiceCategory.objects.filter(is_active=True).prefetch_related("skills")
    return {
        "services": [
            {
                **_names(category),
                "skills": [_names(skill) for skill in category.skills.all() if skill.is_active],
            }
            for category in categories
        ],
        "areas": [_names(area) for area in Area.objects.filter(is_active=True)],
    }


def _visible():
    return WorkerProfile.objects.filter(user__is_active=True, user__is_suspended=False)


def worker_card(worker, starting_price=None):
    return {
        "id": worker.pk,
        "display_name": worker.display_name,
        "trust_score": worker.trust_score,
        "avg_rating": float(worker.avg_rating),
        "review_count": worker.review_count,
        "verified_jobs": worker.verified_jobs_count,
        "identity_verified": worker.identity_verified,
        "years_experience": worker.years_experience,
        "visit_charge_taka": worker.visit_charge,
        "starting_price_taka": starting_price,
        "availability": worker.availability_status,
        "is_new": worker.is_new,
    }


def saved_area(user):
    profile = CustomerProfile.objects.filter(user=user).select_related("default_area").first()
    return profile.default_area if profile else None


def search_workers(user, category, area=None, skill=None, available_now=False):
    if not area:
        saved = saved_area(user)
        area = saved.slug if saved else None
    offers = Q(skill_links__skill__category__slug=category)
    if skill:
        offers &= Q(skill_links__skill__slug=skill)
    workers = _visible().filter(offers)
    if area:
        workers = workers.filter(area_links__area__slug=area)
    if available_now:
        workers = workers.filter(availability_status=WorkerProfile.Availability.AVAILABLE)
    workers = (
        workers.exclude(availability_status=WorkerProfile.Availability.OFFLINE)
        .annotate(starting_price=Min("skill_links__starting_price", filter=offers))
        .order_by("-trust_score", "-verified_jobs_count", "display_name")
    )
    found = [worker_card(w, w.starting_price) for w in workers[:MAX_WORKERS]]
    return {"category": category, "area": area or "all", "count": len(found), "workers": found}


def _findable(worker_id):
    worker = _visible().filter(pk=worker_id).first()
    if worker is None or not is_setup_complete(worker):
        return None
    return worker


def get_worker(user, worker_id):
    worker = _findable(worker_id)
    if worker is None:
        return {"error": "No worker with this id."}
    links = worker.skill_links.select_related("skill")
    return {
        **worker_card(worker),
        "bio_written_by_worker": worker.bio[:BIO_LIMIT],
        "skills": [
            {**_names(link.skill), "starting_price_taka": link.starting_price} for link in links
        ],
        "areas": [_names(link.area) for link in worker.area_links.select_related("area")],
    }


def explain_trust_score(user, worker_id):
    worker = _findable(worker_id)
    if worker is None:
        return {"error": "No worker with this id."}
    return {
        "worker": worker.display_name,
        "trust_score": worker.trust_score,
        "is_new": worker.is_new,
        "breakdown": latest_breakdown(worker),
    }


def _first_name(name):
    return name.split()[0] if name else ""


def _booking_row(booking, user):
    request = booking.service_request
    as_customer = booking.customer_id == user.pk
    return {
        "booking_id": booking.pk,
        "you_are": "customer" if as_customer else "worker",
        "service": _names(request.category),
        "area": _names(request.area),
        "date": request.preferred_date.isoformat(),
        "time_slot": request.preferred_slot,
        "status": booking.status,
        "other_person": (
            booking.worker.display_name if as_customer else _first_name(booking.customer.full_name)
        ),
    }


def my_bookings(user, scope="active"):
    bookings = Booking.objects.filter(Q(customer=user) | Q(worker__user=user)).select_related(
        "customer", "worker__user", "service_request__category", "service_request__area"
    )
    active = Q(status__in=Booking.ACTIVE_STATUSES)
    bookings = bookings.exclude(active) if scope == "past" else bookings.filter(active)
    latest = bookings.order_by("-created_at")[:MAX_BOOKINGS]
    return {"scope": scope, "bookings": [_booking_row(b, user) for b in latest]}


HANDLERS = {
    "list_services_and_areas": list_services_and_areas,
    "search_workers": search_workers,
    "get_worker": get_worker,
    "explain_trust_score": explain_trust_score,
    "my_bookings": my_bookings,
}


def run_tool(user, name, arguments):
    handler = HANDLERS.get(name)
    if handler is None:
        return {"error": f"Unknown tool {name}."}
    try:
        return handler(user, **(arguments or {}))
    except (TypeError, ValueError):
        return {"error": "The tool input was not valid."}
