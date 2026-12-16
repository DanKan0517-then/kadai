"""Business DNA -> website document.

Pipeline (each step small, testable, and with an offline fallback):
  1. facts      : normalise the DNA (incl. skipped answers -> sensible defaults)
  2. theme      : computed from the chosen look + personality sliders
  3. menu       : owner's items -> structured items (category, tags from their notes, photo)
  4. art direct : AI picks variants + order (fallback: rules from vibe/personality/ranking)
  5. copy       : AI writes each section in parallel (fallback: templates from facts)
  6. menu copy  : AI writes item descriptions (fallback: owner's notes)
  7. images     : automatic selection from the library, no repeats
  8. assemble + validate against the schema
"""

from __future__ import annotations

import hashlib
import re
import uuid
from copy import deepcopy

from ..ai.copywriter import describe_menu, write_sections
from ..ai.designer import art_direct
from ..archetypes import ARCHETYPES, build_slots
from . import images as I
from .schema import VARIANTS, validate_doc

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]

CATEGORY_RULES: list[tuple[str, list[str]]] = [
    ("Savouries", ["veg puff", "egg puff", "chicken puff", "samosa", "sandwich", "quiche", "pizza", "burger", "cutlet", "savoury", "kachori"]),
    ("Cupcakes & Muffins", ["cupcake", "muffin"]),
    ("Cakes", ["cake", "gateau", "cheesecake", "truffle", "red velvet", "black forest", "tiramisu", "plum"]),
    ("Pastries", ["croissant", "danish", "pastry", "eclair", "éclair", "tart", "swirl", "pain", "puff", "roll", "doughnut", "donut", "bun"]),
    ("Cookies & Brownies", ["cookie", "brownie", "biscuit", "blondie", "macaron", "shortbread"]),
    ("Breads", ["bread", "loaf", "sourdough", "pav", "baguette", "focaccia", "bagel", "rusk"]),
    ("Drinks", ["coffee", "latte", "tea", "chai", "shake", "juice", "cappuccino", "mocha", "lemonade"]),
]
CATEGORY_ORDER = [c for c, _ in CATEGORY_RULES] + ["Bakes"]
TAG_RULES = {"eggless": ["eggless", "egg-free", "no egg"], "bestseller": ["best seller", "bestseller", "best-seller", "most loved", "popular"],
             "new": ["new"], "signature": ["signature", "special"], "vegan": ["vegan"], "seasonal": ["seasonal", "limited"]}


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


def category_for(name: str) -> str:
    n = f" {name.lower()} "
    for cat, words in CATEGORY_RULES:
        if any(w in n for w in words):
            return cat
    return "Bakes"


def tags_for(note: str) -> list[str]:
    n = f" {note.lower()} "
    return [t for t, words in TAG_RULES.items() if any(re.search(rf"\b{re.escape(w)}\b", n) for w in words)]


def parse_price(v) -> float | None:
    try:
        p = float(str(v).replace(",", "").replace("₹", "").strip())
        return p if p >= 0 else None
    except (TypeError, ValueError):
        return None


# ---------------------------------------------------------------------------
# 1. Facts
# ---------------------------------------------------------------------------

def facts_from(biz) -> dict:
    dna = biz.dna or {}
    a = dna.get("answers", {})
    arch = ARCHETYPES.get(biz.archetype) or ARCHETYPES["generic"]
    slots = {s["key"]: s for s in build_slots(biz.archetype)}
    vibe_opts = slots["vibe"]["config"]["options"]
    vibe = next((o for o in vibe_opts if o["id"] == a.get("vibe")), vibe_opts[0])
    sliders = a.get("personality") or {"tone": 50, "price": 50, "era": 60}
    hours = a.get("hours") or {d: {"open": d != "sun", "from": "09:00", "to": "21:00"} for d in DAYS}
    custom = (a.get("custom_orders") or [None])[0]
    identity = dna.get("identity", {})
    return {
        "name": identity.get("name") or biz.name,
        "one_liner": identity.get("one_liner") or "",
        "location": identity.get("location"),
        "archetype": biz.archetype,
        "archetype_label": arch["label"],
        "tone": arch["tone"],
        "vibe": vibe,
        "sliders": sliders,
        "audience": a.get("audience") or [],
        "offerings": a.get("offerings") or [],
        "offerings_title": slots["offerings"]["title"],
        "custom_orders": custom,
        "differentiator": a.get("differentiator") or "",
        "selling_points": (dna.get("insights") or {}).get("selling_points") or [],
        "tagline": (dna.get("insights") or {}).get("tagline"),
        "priorities": a.get("priorities") or slots["priorities"]["config"]["items"],
        "hours": hours,
        "action": (a.get("primary_action") or [arch["actions"][0]])[0],
        "contact": a.get("contact") or {},
        "delivery": (a.get("delivery") or [None])[0],
        "team": a.get("trainers") or a.get("doctors") or [],
    }


def voice_words(f: dict) -> str:
    s = f["sliders"]
    words = [f["tone"]]
    words.append("playful" if s.get("tone", 50) <= 35 else "refined and calm" if s.get("tone", 50) >= 65 else "friendly")
    words.append("premium, unhurried" if s.get("price", 50) >= 65 else "honest value" if s.get("price", 50) <= 35 else "")
    words.append("modern" if s.get("era", 60) >= 65 else "traditional, nostalgic" if s.get("era", 60) <= 35 else "")
    return ", ".join(w for w in words if w)


# ---------------------------------------------------------------------------
# 2-3. Theme and menu
# ---------------------------------------------------------------------------

def theme_from(f: dict) -> dict:
    st = deepcopy(f["vibe"]["style"])
    premium = f["sliders"].get("price", 50)
    st["sat"] = max(10, st["sat"] - 12) if premium >= 70 else st["sat"]
    st["texture"] = "grain" if st["mode"] == "light" else "none"
    return st


def menu_from(f: dict, used: set[str]) -> list[dict]:
    items = []
    for i, row in enumerate(f["offerings"][:24]):
        name = (row.get("name") or "").strip()
        if not name:
            continue
        note = (row.get("note") or "").strip()
        items.append({
            "id": new_id("item"),
            "name": name,
            "price": parse_price(row.get("price")),
            "description": note if note and not tags_for(note) else "",
            "note": note,
            "category": category_for(name),
            "tags": tags_for(note),
            "image": I.pick(f"{name} {category_for(name)}", used),
            "available": True,
            "featured": i == 0,
        })
    return items


# ---------------------------------------------------------------------------
# 4. Art direction fallback
# ---------------------------------------------------------------------------

PRIORITY_TO_SECTION = {
    "today's menu": "menu", "menu": "menu", "custom cakes": "custom_cakes", "photos of the shop": "gallery",
    "customer reviews": "story", "location & hours": "visit", "product range": "menu", "services & prices": "menu",
    "portfolio": "gallery", "about us": "story", "contact": "visit", "timings": "visit", "location": "visit",
}


def art_fallback(f: dict, n_items: int) -> dict:
    s = f["sliders"]
    st = f["vibe"]["style"]
    premium, era = s.get("price", 50), s.get("era", 60)
    hero = "editorial" if premium >= 65 else "fullbleed" if st["mode"] == "dark" or st["radius"] == "soft" else "split"
    menu = "board" if premium >= 65 else "showcase" if n_items >= 5 else "cards"
    order: list[str] = []
    for p in f["priorities"]:
        sec = PRIORITY_TO_SECTION.get(p.lower())
        if sec and sec not in order:
            order.append(sec)
    for sec in ["menu", "custom_cakes", "story", "gallery", "visit", "faq"]:
        if sec not in order:
            order.append(sec)
    return {
        "variants": {"hero": hero, "highlights": "marquee", "menu": menu, "custom_cakes": "split",
                     "story": "split" if era < 65 else "centered", "gallery": "masonry", "visit": "split", "cta_band": "dark"},
        "order": order,
        "rationale": f"{f['vibe']['label']} look, ordered the way you ranked what matters.",
    }


# ---------------------------------------------------------------------------
# 5. Copy fallback (templates built only from the owner's facts)
# ---------------------------------------------------------------------------

def _pick(options: list[str], seed: str) -> str:
    return options[int(hashlib.md5(seed.encode()).hexdigest(), 16) % len(options)]


def _list(words: list[str]) -> str:
    words = [w for w in words if w]
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1] if words else ""


def notice_line(custom: str | None) -> str:
    if not custom:
        return ""
    c = custom.lower()
    if "no" in c.split(",")[0] and "walk-in" in c:
        return ""
    m = re.search(r"(\d+(?:\s*[–-]\s*\d+)?)\s*day", c)
    return f"Order {m.group(1).replace(' ', '')} days ahead." if m and m.group(1) != "1" else "Order a day ahead." if m else ""


def copy_fallback(f: dict, menu: list[dict]) -> dict:
    name, loc = f["name"], f["location"]
    is_food = f["archetype"] == "bakery_cafe"
    top = [i["name"] for i in menu[:3]]
    vibe = f["vibe"]["id"]
    headline = f["tagline"] or (f["selling_points"][0] if f["selling_points"] and len(f["selling_points"][0].split()) <= 7 else None) or _pick(
        {"rustic": ["Warm from the oven, worth the walk.", "Slow mornings. Good bread.", "Baked for the people next door."],
         "pastel": ["Little treats for big moments.", "Sweet things, made with care.", "Your new favourite sweet stop."]}.get(vibe, [f"Welcome to {name}."]), name)
    audience = [a.lower() for a in f["audience"][:2]]
    sub = (f"{_list(top)}" + (f" for {_list(audience)}" if audience else "") + (f" in {loc}." if loc else ".")) if top else (f["one_liner"] or f["archetype_label"])
    sub = sub[0].upper() + sub[1:]
    diff = f["differentiator"].strip()
    story_body = diff if diff else f"{name} is a {f['archetype_label'].lower()}{' in ' + loc if loc else ''}."
    cake_items = [i for i in menu if i["category"] == "Cakes"]
    notice = notice_line(f["custom_orders"])
    return {
        "hero": {"eyebrow": (f"Baked in {loc}" if is_food else loc) if loc else f["archetype_label"], "headline": headline, "subheadline": sub,
                 "cta_primary": f["action"], "cta_secondary": f"See the {f['offerings_title'].lower()}"},
        "highlights": {"items": (f["selling_points"] or [])[:4]},
        "menu": {"eyebrow": "Fresh today" if is_food else "What we offer", "title": f"The {f['offerings_title'].lower()}",
                 "intro": "Our current favourites. Ask us about what's fresh out of the oven." if is_food else "Our most popular picks."},
        "custom_cakes": {"eyebrow": "Made to order", "title": "Cakes for your big days",
                         "body": "Birthdays, anniversaries, office parties. Tell us the date, the flavour and the feel, and we'll make it yours. " + notice,
                         "flavours": [i["name"] for i in cake_items][:6], "cta": "Enquire about a cake"},
        "story": {"eyebrow": "Our story", "title": f"Why people choose {name}", "body": story_body},
        "gallery": {"title": "From our kitchen" if is_food else "A closer look", "subtitle": "A peek at what we make every day."},
        "offers": {"title": "This week's offers"},
        "visit": {"title": "Come say hello", "note": f"Find us in {loc}." if loc else "We'd love to see you."},
        "faq": {"title": "Good to know"},
        "cta_band": {"title": "Craving something?", "body": "Message us and we'll have it ready for you." if f["contact"].get("whatsapp", True) else "Call us and we'll have it ready for you.",
                     "cta": f["action"]},
        "footer": {"tagline": f["one_liner"] or f["archetype_label"]},
    }


def faqs_from(f: dict, menu: list[dict]) -> list[dict]:
    out = []
    if f["custom_orders"]:
        a = f["custom_orders"]
        out.append({"q": "Do you take custom cake orders?", "a": f"{a}." if not a.endswith(".") else a})
    eggless = [i["name"] for i in menu if "eggless" in i["tags"]]
    if eggless:
        out.append({"q": "Do you have eggless options?", "a": f"Yes: {_list(eggless[:4])}."})
    if f["delivery"]:
        out.append({"q": "Do you deliver?", "a": f"{f['delivery']}."})
    out.append({"q": "How do I order?", "a": f"Tap \"{f['action']}\" or use the order button on any item. We'll confirm on WhatsApp." if f["contact"].get("whatsapp", True) else f"Tap \"{f['action']}\" and we'll confirm your order."})
    return [{"id": new_id("faq"), **x} for x in out]


# ---------------------------------------------------------------------------
# Assemble
# ---------------------------------------------------------------------------

def generate(biz) -> tuple[dict, dict]:
    """Return (site doc, report). Report says which steps used AI."""
    f = facts_from(biz)
    used: set[str] = set()
    report: dict = {}

    menu = menu_from(f, used)
    theme = theme_from(f)

    brief = {
        "business": f["name"], "type": f["archetype_label"], "location": f["location"], "what_they_do": f["one_liner"],
        "look": f["vibe"]["label"], "voice": voice_words(f), "customers": f["audience"],
        "best_sellers": [f"{i['name']} (₹{int(i['price'])})" if i["price"] else i["name"] for i in menu[:6]],
        "owners_words_on_what_makes_them_different": f["differentiator"], "selling_points": f["selling_points"],
        "custom_orders": f["custom_orders"], "main_action": f["action"], "owner_ranked_priorities": f["priorities"],
    }

    fallback_art = art_fallback(f, len(menu))
    art, report["art_director"] = art_direct(brief, fallback_art)

    fallback_copy = copy_fallback(f, menu)
    content, report["copywriter"] = write_sections(brief, fallback_copy)
    # Fields the AI must never change: buttons map to real actions, flavour list to real items
    content["hero"]["cta_primary"] = f["action"]
    content["cta_band"]["cta"] = f["action"]
    content["custom_cakes"]["flavours"] = fallback_copy["custom_cakes"]["flavours"]
    content["custom_cakes"]["cta"] = fallback_copy["custom_cakes"]["cta"]
    content["highlights"] = fallback_copy["highlights"]
    content["footer"] = fallback_copy["footer"]

    cats = sorted({i["category"] for i in menu}, key=CATEGORY_ORDER.index)
    desc, report["menu_writer"] = describe_menu(menu, brief, CATEGORY_ORDER)
    for it in menu:
        d = desc.get(it["id"], {})
        if d.get("description"):
            it["description"] = d["description"]
        it.pop("note", None)
    cats = sorted({i["category"] for i in menu}, key=CATEGORY_ORDER.index)

    # Images: hero gets the best seller, story the baker, cakes a celebration cake, gallery the rest
    lead = menu[0]["name"] if menu else "bakery pastry"
    content["hero"]["image"] = I.pick(f"{lead} hero bakery", set())  # hero may reuse the lead item's photo theme
    used.add(content["hero"]["image"]["id"])
    content["story"]["image"] = I.pick("baker hands dough kneading handmade", used)
    content["custom_cakes"]["image"] = I.pick("cake custom birthday celebration designer", used)
    gallery = [I.pick(q, used) for q in ["shop display counter", "croissant batch tray", "bread loaf", "cupcakes party", "coffee latte", "brownie cookie"]]
    content["gallery"]["images"] = gallery
    report["images"] = "library"

    # Sections
    v = art["variants"]
    sections = [{"id": "hero", "type": "hero", "variant": v["hero"]}]
    if content["highlights"]["items"]:
        sections.append({"id": "highlights", "type": "highlights", "variant": v.get("highlights", "marquee")})
    for sec in art["order"]:
        if sec == "custom_cakes" and (not f["custom_orders"] or "walk-in" in (f["custom_orders"] or "").lower()):
            continue
        sections.append({"id": sec, "type": sec, "variant": v.get(sec, VARIANTS[sec][0])})
    sections.append({"id": "offers", "type": "offers", "variant": "cards"})
    sections.append({"id": "cta_band", "type": "cta_band", "variant": v.get("cta_band", "dark")})
    # offers sits right after the menu
    sec_ids = [s["id"] for s in sections]
    if "menu" in sec_ids:
        offers = sections.pop(sec_ids.index("offers"))
        sections.insert([s["id"] for s in sections].index("menu") + 1, offers)

    contact = f["contact"]
    doc = {
        "version": 1,
        "theme": theme,
        "sections": sections,
        "content": content,
        "data": {
            "business": {"name": f["name"], "location": f["location"], "archetype": f["archetype"],
                         "archetype_label": f["archetype_label"], "one_liner": f["one_liner"], "action": f["action"]},
            "menu": menu,
            "categories": cats,
            "hours": f["hours"],
            "special_hours": [],
            "offers": [],
            "contact": {"phone": contact.get("phone", ""), "whatsapp": contact.get("whatsapp", True), "address": contact.get("address", ""),
                        "instagram": contact.get("instagram", ""), "email": contact.get("email", "")},
            "delivery": {"available": bool(f["delivery"] and "pickup" not in (f["delivery"] or "").lower()), "note": f["delivery"] or ""},
            "custom_orders": {"available": "custom_cakes" in [s["id"] for s in sections], "notice": f["custom_orders"] or ""},
            "faqs": faqs_from(f, menu),
        },
    }
    report["rationale"] = art.get("rationale", "")
    return validate_doc(doc), report
