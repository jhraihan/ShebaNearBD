import re

from apps.catalog.models import Area, ServiceCategory

from .tools import my_bookings, saved_area, search_workers

BANGLA = re.compile(r"[ঀ-৿]")
PHONE_OR_ID = re.compile(r"(?:\+?88)?01\d{9}|\b\d{10,17}\b")
MAX_CARDS = 3

KEYWORDS = {
    "ac-repair": [
        "ac",
        "a/c",
        "aircon",
        "air con",
        "air condition",
        "cooling",
        "fridge",
        "refrigerator",
        "এসি",
        "ঠান্ডা",
        "এয়ার কন্ডিশন",
        "ফ্রিজ",
    ],
    "electrical": [
        "electric",
        "electrician",
        "wiring",
        "wire",
        "light",
        "fan",
        "switch",
        "socket",
        "circuit",
        "ips",
        "বিদ্যুৎ",
        "ইলেকট্রিক",
        "কারেন্ট",
        "লাইট",
        "ফ্যান",
        "সুইচ",
        "ওয়্যারিং",
    ],
    "plumbing": [
        "plumber",
        "plumbing",
        "pipe",
        "tap",
        "leak",
        "water",
        "toilet",
        "drain",
        "pump",
        "পানি",
        "কল",
        "পাইপ",
        "লিক",
        "প্লাম্বার",
        "পাম্প",
        "ড্রেন",
    ],
    "appliance-repair": [
        "washing machine",
        "tv",
        "television",
        "microwave",
        "oven",
        "stove",
        "purifier",
        "ওয়াশিং",
        "টিভি",
        "মাইক্রোওয়েভ",
        "চুলা",
        "পিউরিফায়ার",
    ],
    "carpentry": [
        "carpenter",
        "wood",
        "door",
        "window",
        "furniture",
        "cabinet",
        "lock",
        "কাঠ",
        "দরজা",
        "জানালা",
        "আসবাব",
        "ফার্নিচার",
        "তালা",
    ],
    "painting": [
        "paint",
        "painter",
        "colour",
        "color",
        "putty",
        "waterproof",
        "রং",
        "রঙ",
        "পেইন্ট",
        "পুটি",
    ],
    "cleaning": [
        "clean",
        "cleaning",
        "pest",
        "sofa",
        "carpet",
        "পরিষ্কার",
        "ক্লিন",
        "পোকা",
        "সোফা",
    ],
    "vehicle-mechanic": [
        "car",
        "bike",
        "motorcycle",
        "vehicle",
        "engine",
        "tyre",
        "tire",
        "mechanic",
        "গাড়ি",
        "বাইক",
        "মোটরসাইকেল",
        "ইঞ্জিন",
        "টায়ার",
    ],
}
INTENTS = {
    "bookings": ["booking", "my job", "where is", "status", "বুকিং", "কোথায়", "কাজ আছে"],
    "tips": ["more job", "get job", "more work", "বেশি কাজ", "কাজ পাব", "কাজ পাবো"],
    "trust": ["trust", "safe", "verify", "verified", "score", "ট্রাস্ট", "নিরাপদ", "যাচাই"],
}

TEXT = {
    "privacy": {
        "en": "Please don't share phone numbers or ID numbers here. I don't need them.",
        "bn": "দয়া করে এখানে ফোন নম্বর বা আইডি নম্বর দেবেন না। এগুলো লাগবে না।",
    },
    "tips": {
        "en": "To get more jobs: complete your profile, add a clear photo, set your prices, get "
        "your NID checked, answer new requests quickly, and ask happy customers to confirm the "
        "job and leave a review.",
        "bn": "বেশি কাজ পেতে: প্রোফাইল পূর্ণ করুন, পরিষ্কার ছবি দিন, দাম লিখুন, NID যাচাই করান, নতুন "
        "অনুরোধে দ্রুত উত্তর দিন, আর খুশি গ্রাহকদের কাজ নিশ্চিত করে রিভিউ দিতে বলুন।",
    },
    "trust": {
        "en": "Every worker has a trust score from 0 to 100. It goes up with jobs that customers "
        "confirmed, good ratings, a checked identity and quick replies. Cancellations pull it "
        "down. Open a worker's profile to see the full breakdown.",
        "bn": "প্রত্যেক কর্মীর ০ থেকে ১০০ পর্যন্ত ট্রাস্ট স্কোর আছে। গ্রাহকের নিশ্চিত করা কাজ, ভালো রেটিং, "
        "যাচাই করা পরিচয় আর দ্রুত উত্তরে স্কোর বাড়ে। বাতিল করলে কমে। পুরো হিসাব কর্মীর প্রোফাইলে দেখুন।",
    },
    "help": {
        "en": 'Tell me what needs fixing and your area, for example "AC not cooling in '
        'Mirpur". I can also show your bookings or explain trust scores.',
        "bn": 'কী সমস্যা আর কোন এলাকায় বলুন, যেমন "মিরপুরে এসি ঠান্ডা হচ্ছে না"। আমি আপনার বুকিং '
        "দেখাতে বা ট্রাস্ট স্কোর বোঝাতেও পারি।",
    },
    "need_service": {
        "en": "What needs fixing in {area}? For example AC, plumbing, electrical or painting.",
        "bn": "{area}-তে কী কাজ লাগবে? যেমন এসি, প্লাম্বিং, ইলেকট্রিক বা রং।",
    },
    "found": {
        "en": "Top {service} workers in {area}: {names}. Press Book on a card below.",
        "bn": "{area}-তে সেরা {service} কর্মী: {names}। নিচের কার্ড থেকে বুক চাপুন।",
    },
    "found_any": {
        "en": "Top {service} workers: {names}. Press Book on a card below. Tell me your area to "
        "see workers near you, or save your area in your profile.",
        "bn": "সেরা {service} কর্মী: {names}। নিচের কার্ড থেকে বুক চাপুন। কাছের কর্মী দেখতে আপনার এলাকা "
        "বলুন, অথবা প্রোফাইলে এলাকা সেভ করুন।",
    },
    "none_any": {
        "en": "No {service} workers are available yet. Please check again later.",
        "bn": "এখনো কোনো {service} কর্মী পাওয়া যাচ্ছে না। পরে আবার দেখুন।",
    },
    "none": {
        "en": "No {service} workers in {area} yet. Try a nearby area or search all workers.",
        "bn": "{area}-তে এখনো কোনো {service} কর্মী নেই। কাছের অন্য এলাকা দিয়ে চেষ্টা করুন।",
    },
    "no_bookings": {
        "en": "You have no active bookings right now.",
        "bn": "এখন আপনার কোনো চলমান বুকিং নেই।",
    },
    "bookings": {"en": "Your active bookings:", "bn": "আপনার চলমান বুকিং:"},
}
STATUS = {
    "PENDING": ("waiting for the worker to accept", "কর্মীর গ্রহণের অপেক্ষায়"),
    "ACCEPTED": ("accepted", "গ্রহণ করা হয়েছে"),
    "ON_THE_WAY": ("worker is on the way", "কর্মী রওনা দিয়েছেন"),
    "IN_PROGRESS": ("work in progress", "কাজ চলছে"),
    "AWAITING_CONFIRMATION": ("waiting for your confirmation", "নিশ্চিতকরণের অপেক্ষায়"),
    "DISPUTED": ("under review", "পর্যালোচনা চলছে"),
}


def _matches(text, word):
    if BANGLA.search(word):
        return word in text
    end = r"\b" if len(word) <= 3 else ""
    return re.search(rf"\b{re.escape(word)}{end}", text) is not None


def _has(text, words):
    return any(_matches(text, word) for word in words)


def _language(text):
    return "bn" if BANGLA.search(text) else "en"


def _name(item, language):
    return getattr(item, f"name_{language}") or item.name_en


def _find_category(text):
    scores = {}
    for category in ServiceCategory.objects.filter(is_active=True).prefetch_related("skills"):
        words = KEYWORDS.get(category.slug, []) + [category.name_en.lower(), category.name_bn]
        words += [s.name_en.lower() for s in category.skills.all()] + [
            s.name_bn for s in category.skills.all()
        ]
        hits = sum(1 for word in words if _has(text, [word]))
        if hits:
            scores[category] = hits
    return max(scores, key=scores.get) if scores else None


def _find_area(text):
    for area in Area.objects.filter(is_active=True):
        if _has(text, [area.name_en.lower(), area.slug.replace("-", " "), area.name_bn]):
            return area
    return None


def _say(key, language, **values):
    return TEXT[key][language].format(**values)


def _worker_line(worker, language):
    rating = f", {worker['avg_rating']:.1f}★" if worker["review_count"] else ""
    trust = "ট্রাস্ট" if language == "bn" else "trust"
    return f"{worker['display_name']} ({trust} {worker['trust_score']}{rating})"


def _search(user, category, area, language):
    area = area or saved_area(user)
    found = search_workers(user, category.slug, area.slug if area else None)["workers"]
    found = found[:MAX_CARDS]
    values = {"service": _name(category, language)}
    if area:
        values["area"] = _name(area, language)
    if not found:
        return _say("none" if area else "none_any", language, **values), []
    names = ", ".join(_worker_line(w, language) for w in found)
    message = "found" if area else "found_any"
    return _say(message, language, names=names, **values), [w["id"] for w in found]


def _booking_line(row, language):
    english, bangla = STATUS.get(row["status"], (row["status"], row["status"]))
    label = bangla if language == "bn" else english
    service = row["service"][f"name_{language}"]
    return f"• {service}, {row['date']}: {label} ({row['other_person']})"


def _bookings(user, language):
    rows = my_bookings(user, "active")["bookings"]
    if not rows:
        return _say("no_bookings", language)
    lines = [_booking_line(row, language) for row in rows]
    return "\n".join([_say("bookings", language), *lines])


def answer(user, text):
    lowered = text.lower()
    language = _language(text)
    if PHONE_OR_ID.search(text):
        return _say("privacy", language), []
    if _has(lowered, INTENTS["bookings"]):
        return _bookings(user, language), []
    if _has(lowered, INTENTS["tips"]) or (user.role == "WORKER" and "job" in lowered):
        return _say("tips", language), []
    if _has(lowered, INTENTS["trust"]):
        return _say("trust", language), []
    category, area = _find_category(lowered), _find_area(lowered)
    if category:
        return _search(user, category, area, language)
    if area:
        return _say("need_service", language, area=_name(area, language)), []
    return _say("help", language), []


def stream_reply(user, text):
    reply, worker_ids = answer(user, text)
    yield {"type": "message", "id": "demo", "text": reply}
    if worker_ids:
        yield {"type": "workers", "ids": worker_ids}
    yield {"type": "done"}
