"""Business archetypes and the interview slots each one needs.

The AI decides *which* archetype a business is and *how* to phrase each
question, but the set of things we need to learn (slots) lives here, so the
interview never drifts, repeats itself, or forgets something the website needs.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

# ---------------------------------------------------------------------------
# Shared building blocks
# ---------------------------------------------------------------------------

PERSONALITY_SLIDERS = [
    {"id": "tone", "left": "Playful", "right": "Serious", "default": 50},
    {"id": "price", "left": "Affordable", "right": "Premium", "default": 50},
    {"id": "era", "left": "Traditional", "right": "Modern", "default": 60},
]

DIFFERENTIATOR_Q = "What makes customers pick you over the place next door?"


def _style(mode: str, hue: int, sat: int, heading: str, body: str, radius: str) -> dict:
    return {
        "mode": mode,
        "hue": hue,
        "sat": sat,
        "font_heading": heading,
        "font_body": body,
        "radius": radius,
    }


# ---------------------------------------------------------------------------
# Archetype definitions
# ---------------------------------------------------------------------------

ARCHETYPES: dict[str, dict[str, Any]] = {
    "bakery_cafe": {
        "label": "Bakery & Café",
        "icon": "croissant",
        "tone": "warm, homely and a little playful",
        "keywords": [
            "bakery", "bake", "baker", "cake", "cakes", "cafe", "café", "coffee", "pastry",
            "pastries", "sweets", "sweet shop", "dessert", "restaurant", "food", "kitchen",
            "biryani", "tiffin", "mess", "cloud kitchen", "bread", "cookies", "brownie",
            "juice", "tea", "chai", "snacks", "catering", "eatery", "dhaba", "pizza", "burger",
        ],
        "vibes": [
            {
                "id": "rustic",
                "label": "Rustic & warm",
                "description": "Kraft paper, handwritten notes, the smell of butter.",
                "style": _style("light", 26, 55, "Fraunces", "DM Sans", "soft"),
            },
            {
                "id": "pastel",
                "label": "Pastel & playful",
                "description": "Soft pinks, sprinkles, made for Instagram.",
                "style": _style("light", 340, 70, "Quicksand", "Quicksand", "round"),
            },
        ],
        "audience": ["Office crowd", "Families", "Students", "Party & event orders",
                     "Health-conscious eaters", "Tourists"],
        "offerings": {
            "title": "Menu",
            "question": "What are your best sellers? Add a few with prices.",
            "columns": [
                {"key": "name", "label": "Item", "placeholder": "Butter croissant"},
                {"key": "price", "label": "Price (₹)", "placeholder": "80", "type": "number"},
                {"key": "note", "label": "Note", "placeholder": "Eggless available"},
            ],
        },
        "special": {
            "key": "custom_orders",
            "title": "Custom orders",
            "ui": "chips",
            "question": "Do you take custom orders, like birthday cakes or bulk boxes?",
            "config": {"single": True, "options": [
                "Yes, with 1 day notice", "Yes, with 2–3 days notice",
                "Only bulk or party orders", "No, walk-in only"]},
        },
        "priorities": ["Today's menu", "Custom cakes", "Photos of the shop",
                       "Customer reviews", "Location & hours"],
        "actions": ["Order on WhatsApp", "Call to order", "Visit the shop", "Pre-order online"],
    },
    "fitness": {
        "label": "Gym & Fitness",
        "icon": "dumbbell",
        "tone": "punchy, energetic and motivating",
        "keywords": [
            "gym", "fitness", "crossfit", "yoga", "workout", "trainer", "training",
            "pilates", "zumba", "martial", "boxing", "mma", "karate", "aerobics",
            "calisthenics", "bodybuilding", "strength", "cardio", "dance fitness",
        ],
        "vibes": [
            {
                "id": "intense",
                "label": "Dark & intense",
                "description": "Black, heavy type, sweat and chalk.",
                "style": _style("dark", 14, 90, "Bebas Neue", "Inter", "sharp"),
            },
            {
                "id": "friendly",
                "label": "Bright & friendly",
                "description": "Fresh colours, welcoming to first-timers.",
                "style": _style("light", 162, 60, "Outfit", "Outfit", "round"),
            },
        ],
        "audience": ["Beginners", "Serious lifters", "Women-only batches", "Seniors",
                     "Students", "Weight-loss goals"],
        "offerings": {
            "title": "Plans",
            "question": "What membership plans do you offer?",
            "columns": [
                {"key": "name", "label": "Plan", "placeholder": "Monthly"},
                {"key": "price", "label": "Price (₹)", "placeholder": "1500", "type": "number"},
                {"key": "note", "label": "Includes", "placeholder": "Gym + cardio"},
            ],
        },
        "special": {
            "key": "trainers",
            "title": "Trainers",
            "ui": "quick_list",
            "question": "Who are your trainers? People join gyms for the coaches.",
            "config": {"columns": [
                {"key": "name", "label": "Name", "placeholder": "Arun"},
                {"key": "speciality", "label": "Speciality", "placeholder": "Strength & conditioning"},
            ], "min_rows": 1},
        },
        "priorities": ["Membership plans", "Class timetable", "Trainers",
                       "Transformations", "Facilities"],
        "actions": ["Book a free trial", "WhatsApp us", "Call us", "Visit for a tour"],
    },
    "salon_beauty": {
        "label": "Salon & Beauty",
        "icon": "scissors",
        "tone": "polished, friendly and a little glamorous",
        "keywords": [
            "salon", "spa", "beauty", "parlour", "parlor", "hair", "makeup", "make-up",
            "nail", "nails", "bridal", "barber", "grooming", "mehendi", "henna",
            "facial", "skin care", "lashes", "waxing", "unisex",
        ],
        "vibes": [
            {
                "id": "luxe",
                "label": "Luxe & minimal",
                "description": "Champagne tones, quiet luxury, lots of space.",
                "style": _style("light", 36, 45, "Cormorant Garamond", "Manrope", "soft"),
            },
            {
                "id": "trendy",
                "label": "Bold & trendy",
                "description": "Vivid colour, confident type, very now.",
                "style": _style("light", 296, 75, "Space Grotesk", "Space Grotesk", "round"),
            },
        ],
        "audience": ["Brides", "Working professionals", "College students",
                     "Men's grooming", "Kids"],
        "offerings": {
            "title": "Services",
            "question": "Which services should be on your price list?",
            "columns": [
                {"key": "name", "label": "Service", "placeholder": "Haircut & styling"},
                {"key": "price", "label": "Price (₹)", "placeholder": "600", "type": "number"},
                {"key": "note", "label": "Duration", "placeholder": "45 min"},
            ],
        },
        "special": {
            "key": "specialities",
            "title": "Specialities",
            "ui": "chips",
            "question": "What are you known for? Pick everything that fits.",
            "config": {"single": False, "options": [
                "Hair colour", "Bridal makeup", "Skin treatments", "Nail art",
                "Spa & massage", "Keratin & smoothening"]},
        },
        "priorities": ["Services & prices", "Bridal packages", "Before & after photos",
                       "Stylists", "Offers"],
        "actions": ["Book an appointment", "WhatsApp us", "Call us", "Walk in anytime"],
    },
    "clinic_wellness": {
        "label": "Clinic & Wellness",
        "icon": "stethoscope",
        "tone": "calm, reassuring and clear",
        "keywords": [
            "clinic", "doctor", "dental", "dentist", "physio", "physiotherapy", "hospital",
            "therapy", "therapist", "ayurveda", "homeopathy", "siddha", "dietitian",
            "nutrition", "eye care", "optical", "skin clinic", "dermatology", "pharmacy",
            "diagnostic", "lab", "counselling", "veterinary", "vet", "pet clinic",
        ],
        "vibes": [
            {
                "id": "calm",
                "label": "Calm & clinical",
                "description": "Clean blues, clear type, instantly trustworthy.",
                "style": _style("light", 202, 60, "Manrope", "Manrope", "soft"),
            },
            {
                "id": "caring",
                "label": "Warm & caring",
                "description": "Soft greens, gentle shapes, feels like family.",
                "style": _style("light", 150, 35, "Fraunces", "DM Sans", "round"),
            },
        ],
        "audience": ["Families", "Seniors", "Children", "Working professionals",
                     "Sports injuries"],
        "offerings": {
            "title": "Treatments",
            "question": "Which treatments or consultations do you offer?",
            "columns": [
                {"key": "name", "label": "Treatment", "placeholder": "General consultation"},
                {"key": "price", "label": "Price (₹)", "placeholder": "400", "type": "number"},
                {"key": "note", "label": "Note", "placeholder": "Same-day slots"},
            ],
        },
        "special": {
            "key": "doctors",
            "title": "Doctors",
            "ui": "quick_list",
            "question": "Who are the doctors or practitioners patients will see?",
            "config": {"columns": [
                {"key": "name", "label": "Name", "placeholder": "Dr. Meena R"},
                {"key": "speciality", "label": "Qualification", "placeholder": "BDS, MDS (Ortho)"},
            ], "min_rows": 1},
        },
        "priorities": ["Doctors", "Treatments", "Timings", "Location", "Patient reviews"],
        "actions": ["Book an appointment", "Call the clinic", "WhatsApp us", "Get directions"],
    },
    "retail_shop": {
        "label": "Retail Shop",
        "icon": "store",
        "tone": "friendly, straightforward and helpful",
        "keywords": [
            "shop", "store", "retail", "boutique", "electricals", "electrical", "hardware",
            "mobile", "textile", "textiles", "saree", "sarees", "clothing", "garments",
            "supermarket", "grocery", "provisions", "stationery", "jewellery", "jewelry",
            "furniture", "electronics", "footwear", "toys", "books", "gifts", "plants", "nursery",
        ],
        "vibes": [
            {
                "id": "modern",
                "label": "Clean & modern",
                "description": "Crisp layout, product-first, easy to browse.",
                "style": _style("light", 222, 70, "Inter", "Inter", "soft"),
            },
            {
                "id": "classic",
                "label": "Classic & trusted",
                "description": "Rich colours, serif type, decades of goodwill.",
                "style": _style("light", 8, 60, "Playfair Display", "DM Sans", "sharp"),
            },
        ],
        "audience": ["Local families", "Contractors & bulk buyers", "Young shoppers",
                     "Wholesale customers", "Online customers"],
        "offerings": {
            "title": "Products",
            "question": "What do you sell? Add your main products or categories.",
            "columns": [
                {"key": "name", "label": "Product or category", "placeholder": "LED bulbs"},
                {"key": "price", "label": "From (₹)", "placeholder": "99", "type": "number"},
                {"key": "note", "label": "Note", "placeholder": "Philips, Havells"},
            ],
        },
        "special": {
            "key": "delivery",
            "title": "Delivery",
            "ui": "chips",
            "question": "Do you deliver?",
            "config": {"single": True, "options": [
                "Free home delivery", "Delivery for a small fee",
                "Delivery for bulk orders only", "Pickup from the store only"]},
        },
        "priorities": ["Product range", "Brands we stock", "Offers",
                       "Location & hours", "Why buy from us"],
        "actions": ["WhatsApp for prices", "Call us", "Visit the store", "Order online"],
    },
    "home_services": {
        "label": "Home Services",
        "icon": "wrench",
        "tone": "trustworthy, practical and no-nonsense",
        "keywords": [
            "plumber", "plumbing", "electrician", "carpenter", "carpentry", "cleaning",
            "pest", "repair", "repairs", "ac service", "painting", "painter", "interior",
            "contractor", "mechanic", "laundry", "movers", "packers", "waterproofing",
            "appliance", "car wash", "garage",
        ],
        "vibes": [
            {
                "id": "reliable",
                "label": "Reliable & bold",
                "description": "Strong blues, big buttons, call us now.",
                "style": _style("light", 214, 80, "Archivo", "Inter", "sharp"),
            },
            {
                "id": "local",
                "label": "Friendly & local",
                "description": "Warm greens, faces you know, neighbourhood feel.",
                "style": _style("light", 140, 45, "Outfit", "Outfit", "round"),
            },
        ],
        "audience": ["Homeowners", "Apartments & societies", "Offices", "Landlords", "Shops"],
        "offerings": {
            "title": "Services",
            "question": "What jobs do you take on? Starting prices help people call.",
            "columns": [
                {"key": "name", "label": "Service", "placeholder": "AC servicing"},
                {"key": "price", "label": "From (₹)", "placeholder": "499", "type": "number"},
                {"key": "note", "label": "Note", "placeholder": "Same-day visit"},
            ],
        },
        "special": {
            "key": "service_area",
            "title": "Service area",
            "ui": "text",
            "question": "Which areas do you cover?",
            "config": {"placeholder": "Anna Nagar, Kilpauk, Aminjikarai and nearby…", "short": True},
        },
        "priorities": ["Services", "Areas we cover", "Pricing", "Reviews", "Emergency contact"],
        "actions": ["Call now", "WhatsApp us", "Get a quote", "Book a visit"],
    },
    "coaching_classes": {
        "label": "Coaching & Classes",
        "icon": "graduation-cap",
        "tone": "encouraging, clear and confident",
        "keywords": [
            "tuition", "tuitions", "coaching", "classes", "academy", "teach", "teacher",
            "music", "dance", "coding", "language", "exam", "neet", "jee", "tutor",
            "institute", "abacus", "spoken english", "drawing", "chess", "swimming", "upsc",
        ],
        "vibes": [
            {
                "id": "focused",
                "label": "Smart & focused",
                "description": "Sharp layout, results up front, serious about learning.",
                "style": _style("light", 232, 65, "Space Grotesk", "Inter", "soft"),
            },
            {
                "id": "creative",
                "label": "Fun & creative",
                "description": "Bright colours, playful shapes, kids love it.",
                "style": _style("light", 42, 90, "Outfit", "Outfit", "round"),
            },
        ],
        "audience": ["School students", "College students", "Working adults", "Kids",
                     "Exam aspirants"],
        "offerings": {
            "title": "Courses",
            "question": "Which courses or batches do you run?",
            "columns": [
                {"key": "name", "label": "Course", "placeholder": "Class 10 Maths"},
                {"key": "price", "label": "Fee (₹)", "placeholder": "2500", "type": "number"},
                {"key": "note", "label": "Duration", "placeholder": "per month"},
            ],
        },
        "special": {
            "key": "results",
            "title": "Results",
            "ui": "text",
            "question": "Any results you're proud of? Real numbers only.",
            "config": {"placeholder": "12 students cleared NEET last year…", "short": True},
        },
        "priorities": ["Courses", "Results", "Teachers", "Batch timings", "Fees"],
        "actions": ["Book a demo class", "WhatsApp us", "Call us", "Enrol online"],
    },
    "creative_studio": {
        "label": "Creative Studio",
        "icon": "camera",
        "tone": "confident, stylish and concise",
        "keywords": [
            "photography", "photographer", "studio", "design", "designer", "agency",
            "wedding", "video", "videography", "film", "art", "artist", "tattoo",
            "events", "event", "decor", "decoration", "freelance", "branding", "illustration",
        ],
        "vibes": [
            {
                "id": "editorial",
                "label": "Editorial & minimal",
                "description": "Big images, whitespace, magazine type.",
                "style": _style("light", 30, 12, "Cormorant Garamond", "Inter", "sharp"),
            },
            {
                "id": "experimental",
                "label": "Bold & experimental",
                "description": "Dark canvas, electric accents, unforgettable.",
                "style": _style("dark", 266, 85, "Space Grotesk", "Space Grotesk", "sharp"),
            },
        ],
        "audience": ["Couples", "Brands & startups", "Families", "Event planners",
                     "Musicians & artists"],
        "offerings": {
            "title": "Packages",
            "question": "What packages do you offer?",
            "columns": [
                {"key": "name", "label": "Package", "placeholder": "Wedding full day"},
                {"key": "price", "label": "From (₹)", "placeholder": "45000", "type": "number"},
                {"key": "note", "label": "Includes", "placeholder": "2 shooters, album"},
            ],
        },
        "special": {
            "key": "dream_work",
            "title": "Dream work",
            "ui": "text",
            "question": "What kind of work do you want more of?",
            "config": {"placeholder": "Candid destination weddings…", "short": True},
        },
        "priorities": ["Portfolio", "Packages", "About us", "Client love", "Contact"],
        "actions": ["Check availability", "WhatsApp us", "See the portfolio", "Get a quote"],
    },
    "generic": {
        "label": "Local Business",
        "icon": "sparkles",
        "tone": "friendly and clear",
        "keywords": [],
        "vibes": [
            {
                "id": "clean",
                "label": "Clean & professional",
                "description": "Neat, clear and easy to trust.",
                "style": _style("light", 220, 55, "Manrope", "Manrope", "soft"),
            },
            {
                "id": "warm",
                "label": "Warm & personal",
                "description": "Earthy colours, friendly type, human.",
                "style": _style("light", 20, 50, "Fraunces", "DM Sans", "round"),
            },
        ],
        "audience": ["Local residents", "Families", "Professionals", "Businesses", "Students"],
        "offerings": {
            "title": "Offerings",
            "question": "What do you offer? Add your main products or services.",
            "columns": [
                {"key": "name", "label": "Item", "placeholder": "Your main service"},
                {"key": "price", "label": "Price (₹)", "placeholder": "500", "type": "number"},
                {"key": "note", "label": "Note", "placeholder": "Optional detail"},
            ],
        },
        "special": None,
        "priorities": ["What we offer", "About us", "Reviews", "Location & hours", "Contact"],
        "actions": ["WhatsApp us", "Call us", "Visit us", "Book online"],
    },
}


# ---------------------------------------------------------------------------
# Slot builder
# ---------------------------------------------------------------------------

def build_slots(archetype_id: str) -> list[dict]:
    """Ordered list of slots for an archetype. Each slot is a question template."""
    a = ARCHETYPES.get(archetype_id) or ARCHETYPES["generic"]
    off = a["offerings"]
    slots: list[dict] = [
        {
            "key": "vibe",
            "title": "Look & feel",
            "ui": "this_or_that",
            "question": "Which of these feels more like you?",
            "helper": "Pick the one your regulars would say fits. You can fine-tune later.",
            "config": {"options": deepcopy(a["vibes"])},
        },
        {
            "key": "audience",
            "title": "Customers",
            "ui": "chips",
            "question": "Who walks through your door most?",
            "helper": "Pick all that apply, or add your own.",
            "config": {"single": False, "options": list(a["audience"]), "allow_custom": True},
        },
        {
            "key": "offerings",
            "title": off["title"],
            "ui": "quick_list",
            "question": off["question"],
            "helper": "Three to five is plenty. Prices can be updated any time by chat.",
            "config": {"columns": deepcopy(off["columns"]), "min_rows": 1},
        },
    ]
    if a.get("special"):
        sp = deepcopy(a["special"])
        sp.setdefault("helper", "")
        slots.append(sp)
    slots += [
        {
            "key": "differentiator",
            "title": "Your edge",
            "ui": "text",
            "question": DIFFERENTIATOR_Q,
            "helper": "Talk like you would to a friend. Type it or hold the mic.",
            "config": {"placeholder": "Everything is baked fresh every morning, and we remember our regulars' orders…"},
        },
        {
            "key": "personality",
            "title": "Personality",
            "ui": "sliders",
            "question": "Where does your brand sit?",
            "helper": "Drag each slider. This shapes the words and the design.",
            "config": {"sliders": deepcopy(PERSONALITY_SLIDERS)},
        },
        {
            "key": "priorities",
            "title": "What comes first",
            "ui": "rank",
            "question": "What should visitors see first?",
            "helper": "Drag to reorder. The top items go highest on your site.",
            "config": {"items": list(a["priorities"])},
        },
        {
            "key": "hours",
            "title": "Hours",
            "ui": "hours",
            "question": "When are you open?",
            "helper": "Use a preset or set each day.",
            "config": {},
        },
        {
            "key": "primary_action",
            "title": "Main action",
            "ui": "chips",
            "question": "What's the one thing you want visitors to do?",
            "helper": "This becomes the main button on your site.",
            "config": {"single": True, "options": list(a["actions"]), "allow_custom": True},
        },
        {
            "key": "contact",
            "title": "Contact",
            "ui": "contact",
            "question": "How can customers reach you?",
            "helper": "Only what you're happy to show publicly.",
            "config": {},
        },
    ]
    for s in slots:
        s.setdefault("helper", "")
        s.setdefault("config", {})
    return slots


def get_slot(archetype_id: str, key: str) -> dict | None:
    return next((s for s in build_slots(archetype_id) if s["key"] == key), None)


def archetype_public(archetype_id: str) -> dict:
    a = ARCHETYPES.get(archetype_id) or ARCHETYPES["generic"]
    return {"id": archetype_id if archetype_id in ARCHETYPES else "generic",
            "label": a["label"], "icon": a["icon"], "tone": a["tone"]}


def all_archetypes_public() -> list[dict]:
    return [archetype_public(k) for k in ARCHETYPES]
