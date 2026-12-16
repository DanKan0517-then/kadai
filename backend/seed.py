"""Create four demo businesses, run them through the real interview engine, and generate their sites.

    python seed.py            # adds the demos
    python seed.py --reset    # wipes the database first

Prints each business id; open http://localhost:5173/site/<id> to see its site.
"""

import sys

from dotenv import load_dotenv

load_dotenv()

from app import engine  # noqa: E402
from app.db import Base, SessionLocal  # noqa: E402
from app.db import engine as db_engine  # noqa: E402
from app.models import SiteVersion  # noqa: E402
from app.site.generator import generate  # noqa: E402


def hours(days: str, f: str, t: str, extra: dict | None = None) -> dict:
    order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
    h = {d: {"open": d in days.split(","), "from": f, "to": t} for d in order}
    h.update(extra or {})
    return h


DEMOS = [
    {
        "opener": "We're called Butter & Bloom, a home bakery in Anna Nagar. Croissants, brownies and custom birthday cakes.",
        "answers": {
            "vibe": "rustic",
            "audience": ["Families", "Office crowd", "Party & event orders"],
            "offerings": [
                {"name": "Butter croissant", "price": "80", "note": "Baked in small batches"},
                {"name": "Fudge brownie", "price": "60", "note": "Eggless available"},
                {"name": "Cinnamon roll", "price": "90", "note": ""},
                {"name": "Sourdough loaf", "price": "220", "note": "Weekends only"},
                {"name": "Custom birthday cake", "price": "1200", "note": "Per kg"},
            ],
            "custom_orders": ["Yes, with 2–3 days notice"],
            "differentiator": "Everything is baked in our home kitchen every morning in small batches. We only use real butter, never margarine, and most of our cakes can be made eggless.",
            "personality": {"tone": 30, "price": 45, "era": 40},
            "priorities": ["Today's menu", "Custom cakes", "Location & hours", "Customer reviews", "Photos of the shop"],
            "hours": hours("tue,wed,thu,fri,sat,sun", "08:00", "21:00"),
            "primary_action": ["Order on WhatsApp"],
            "contact": {"phone": "98400 12345", "whatsapp": True, "address": "14, 3rd Main Road, Anna Nagar West, Chennai", "instagram": "butterandbloom", "email": ""},
        },
    },
    {
        "opener": "I run Iron Republic, a strength gym in Velachery with personal trainers and evening CrossFit batches.",
        "answers": {
            "vibe": "intense",
            "audience": ["Serious lifters", "Beginners", "Women-only batches"],
            "offerings": [
                {"name": "Monthly", "price": "1800", "note": "Full gym + cardio floor"},
                {"name": "Quarterly", "price": "4800", "note": "Gym + 2 personal training sessions"},
                {"name": "Annual", "price": "15000", "note": "Gym + diet plan + 6 PT sessions"},
            ],
            "trainers": [
                {"name": "Arun Kumar", "speciality": "Strength & conditioning"},
                {"name": "Divya S", "speciality": "CrossFit & mobility"},
                {"name": "Rahul M", "speciality": "Fat loss"},
                {"name": "Kavya R", "speciality": "Women's strength"},
            ],
            "differentiator": "Our trainers actually watch your form on every lift instead of scrolling their phones. We have proper Olympic platforms and a separate women-only batch every evening.",
            "personality": {"tone": 75, "price": 45, "era": 85},
            "priorities": ["Membership plans", "Trainers", "Class timetable", "Transformations", "Facilities"],
            "hours": hours("mon,tue,wed,thu,fri,sat,sun", "05:30", "22:00"),
            "primary_action": ["Book a free trial"],
            "contact": {"phone": "98840 55678", "whatsapp": True, "address": "2nd Floor, 100 Feet Road, Velachery, Chennai", "instagram": "ironrepublic.gym", "email": ""},
        },
    },
    {
        "opener": "My salon is called Glow Studio in Adyar. Haircuts, hair colour and bridal makeup.",
        "answers": {
            "vibe": "luxe",
            "audience": ["Brides", "Working professionals"],
            "offerings": [
                {"name": "Haircut & styling", "price": "600", "note": "45 min"},
                {"name": "Global hair colour", "price": "3500", "note": "2 hrs"},
                {"name": "Keratin treatment", "price": "5500", "note": "3 hrs"},
                {"name": "Classic facial", "price": "1200", "note": "60 min"},
                {"name": "Bridal makeup", "price": "18000", "note": "Trial included"},
            ],
            "specialities": ["Bridal makeup", "Hair colour", "Keratin & smoothening", "Skin treatments"],
            "differentiator": "We take one bride per day so she gets our full attention. Every colour starts with a proper consultation and a strand test.",
            "personality": {"tone": 60, "price": 85, "era": 70},
            "priorities": ["Services & prices", "Bridal packages", "Stylists", "Offers", "Before & after photos"],
            "hours": hours("tue,wed,thu,fri,sat,sun", "10:00", "20:00"),
            "primary_action": ["Book an appointment"],
            "contact": {"phone": "99620 77881", "whatsapp": True, "address": "7, Gandhi Nagar 1st Main Road, Adyar, Chennai", "instagram": "glowstudio.adyar", "email": ""},
        },
    },
    {
        "opener": "SmileCare Dental is a family dental clinic in T Nagar.",
        "answers": {
            "vibe": "calm",
            "audience": ["Families", "Children", "Seniors"],
            "offerings": [
                {"name": "General consultation", "price": "300", "note": "Same-day slots"},
                {"name": "Scaling & polishing", "price": "1200", "note": ""},
                {"name": "Root canal treatment", "price": "4500", "note": "Single sitting where possible"},
                {"name": "Braces & aligners", "price": "35000", "note": "Starting price"},
            ],
            "doctors": [
                {"name": "Dr. Meena R", "speciality": "BDS, MDS (Orthodontics)"},
                {"name": "Dr. Karthik V", "speciality": "BDS, Endodontics"},
            ],
            "differentiator": "We explain every treatment and its cost before we start, with no surprises on the bill. Kids get a slower first visit so they're not scared of the chair.",
            "personality": {"tone": 75, "price": 50, "era": 70},
            "priorities": ["Doctors", "Treatments", "Timings", "Location", "Patient reviews"],
            "hours": hours("mon,tue,wed,thu,fri,sat", "09:00", "20:30", {"sun": {"open": True, "from": "10:00", "to": "13:00"}}),
            "primary_action": ["Book an appointment"],
            "contact": {"phone": "044 2434 5566", "whatsapp": False, "address": "22, Usman Road, T Nagar, Chennai", "instagram": "", "email": "hello@smilecaredental.in"},
        },
    },
]


def run(reset: bool = False) -> list[str]:
    if reset:
        Base.metadata.drop_all(bind=db_engine)
    Base.metadata.create_all(bind=db_engine)
    db = SessionLocal()
    ids = []
    for demo in DEMOS:
        biz = engine.start(db, demo["opener"])
        while (turn := engine.next_turn(db, biz)) is not None:
            engine.answer(db, biz, turn.id, demo["answers"].get(turn.slot), skip=turn.slot not in demo["answers"])
        site, meta = generate(biz)
        db.add(SiteVersion(business_id=biz.id, version=1, site=site, note="Generated",
                           source=f"{meta['design_source']}/{meta['copy_source']}"))
        biz.status = "generated"
        db.commit()
        ids.append(biz.id)
        print(f"{biz.name:<20} {biz.archetype:<16} /site/{biz.id}")
    db.close()
    return ids


if __name__ == "__main__":
    run(reset="--reset" in sys.argv)
