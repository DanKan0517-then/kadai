"""Seed a published demo bakery so a fresh deployment has a live example at /s/butter-and-bloom."""

import logging

from .db import SessionLocal
from .models import Site
from . import engine as E
from .site import service as S

log = logging.getLogger("seed")

OPENER = "We're called Butter & Bloom, a home bakery in Anna Nagar. Croissants, brownies and custom birthday cakes."
ANSWERS = {
    "vibe": "rustic",
    "audience": ["Families", "Party & event orders", "Office crowd"],
    "offerings": [
        {"name": "Butter croissant", "price": "80", "note": "Best seller"},
        {"name": "Fudge brownie", "price": "60", "note": "Eggless available"},
        {"name": "Chocolate truffle cake", "price": "650", "note": "per kg"},
        {"name": "Red velvet cupcake", "price": "90", "note": ""},
        {"name": "Sourdough loaf", "price": "220", "note": ""},
        {"name": "Cinnamon roll", "price": "110", "note": "New"},
    ],
    "custom_orders": ["Yes, with 2–3 days notice"],
    "differentiator": "Everything is baked fresh at 6am in small batches. We use real butter, never margarine. Most cakes can be made eggless.",
    "personality": {"tone": 40, "price": 55, "era": 45},
    "priorities": ["Today's menu", "Custom cakes", "Photos of the shop", "Location & hours", "Customer reviews"],
    "hours": {d: {"open": d != "sun", "from": "08:00", "to": "21:00"} for d in ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]},
    "primary_action": ["Order on WhatsApp"],
    "contact": {"phone": "98400 12345", "whatsapp": True, "address": "14, 3rd Main Road, Anna Nagar West, Chennai", "instagram": "butterandbloom", "email": ""},
}


def seed_demo() -> None:
    db = SessionLocal()
    try:
        if db.query(Site).filter(Site.slug == "butter-and-bloom").first():
            return
        biz = E.start(db, OPENER)
        turn = E.next_turn(db, biz)
        while turn:
            E.answer(db, biz, turn.id, ANSWERS.get(turn.slot), skip=turn.slot not in ANSWERS)
            turn = E.next_turn(db, biz)
        site, _ = S.create(db, biz)
        S.publish(db, site, biz)
        log.info("Seeded demo bakery: business %s, slug %s", biz.id, site.slug)
    except Exception:  # noqa: BLE001 - seeding must never stop the API from starting
        log.exception("Demo seed failed")
    finally:
        db.close()
