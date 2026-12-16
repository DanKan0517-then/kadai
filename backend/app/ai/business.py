"""Business assistant: site health, suggestions, offer ideas, WhatsApp and social copy."""

from __future__ import annotations

import json
from datetime import date, timedelta

from .groq_client import SMART_MODEL, AIUnavailable, FAST_MODEL, chat_json
from .updates import today


# ---------------------------------------------------------------------------
# Calendar (fixed-date and rule-based occasions only, so dates are always right)
# ---------------------------------------------------------------------------

def _nth_weekday(y: int, m: int, weekday: int, n: int) -> date:
    d = date(y, m, 1)
    d += timedelta(days=(weekday - d.weekday()) % 7)
    return d + timedelta(weeks=n - 1)


def occasions(year: int) -> list[tuple[date, str, str]]:
    return [
        (date(year, 1, 1), "New Year", "party cakes and celebration boxes"),
        (date(year, 1, 14), "Pongal", "festive sweets and gift boxes"),
        (date(year, 1, 26), "Republic Day", "a tricolour special"),
        (date(year, 2, 14), "Valentine's Day", "heart cakes and couple boxes"),
        (_nth_weekday(year, 5, 6, 2), "Mother's Day", "pre-order cakes for mums"),
        (_nth_weekday(year, 6, 6, 3), "Father's Day", "gift boxes for dads"),
        (_nth_weekday(year, 8, 6, 1), "Friendship Day", "share boxes"),
        (date(year, 8, 15), "Independence Day", "a tricolour special"),
        (date(year, 9, 5), "Teachers' Day", "thank-you treat boxes"),
        (date(year, 11, 14), "Children's Day", "kids' cupcakes"),
        (date(year, 12, 25), "Christmas", "plum cakes and pre-orders"),
        (date(year, 12, 31), "New Year's Eve", "party orders"),
    ]


def upcoming(days: int = 21) -> list[tuple[date, str, str]]:
    t = today()
    out = [o for y in (t.year, t.year + 1) for o in occasions(y) if 0 <= (o[0] - t).days <= days]
    return sorted(out)[:3]


# ---------------------------------------------------------------------------
# Health check: what's missing on the site (rules, no AI needed)
# ---------------------------------------------------------------------------

def health(doc: dict, unanswered: list[str]) -> dict:
    d, c = doc["data"], doc["content"]
    items: list[dict] = []

    def add(id_, kind, title, body, prompt=None, action=None, weight=1):
        items.append({"id": id_, "kind": kind, "title": title, "body": body, "prompt": prompt, "action": action, "weight": weight})

    menu = d["menu"]
    stock = [x for x in ([c.get("hero", {}).get("image"), c.get("story", {}).get("image")] + c.get("gallery", {}).get("images", [])) if x]
    if all((x or {}).get("source") == "library" for x in stock):
        add("photos", "missing", "Add your own photos", "Your site uses stock photos. Real photos of your bakes and shop build far more trust.",
            action="gallery", weight=3)
    no_price = [i["name"] for i in menu if i.get("price") is None]
    if no_price:
        add("prices", "missing", f"{len(no_price)} item(s) have no price", f"Add prices for {', '.join(no_price[:3])}. Visitors skip items without one.",
            prompt=f"{no_price[0]} is ₹", weight=2)
    no_desc = [i["name"] for i in menu if not i.get("description")]
    if len(no_desc) >= 2:
        add("descriptions", "missing", "Describe your menu", f"{len(no_desc)} items have no description. A line about taste helps people choose.",
            action="menu", weight=1)
    if len(menu) < 5:
        add("menu_size", "missing", "Add a few more items", f"You have {len(menu)} items. Five or more makes the menu feel complete.",
            prompt="Add ", weight=1)
    ct = d["contact"]
    if not ct.get("address"):
        add("address", "missing", "Add your address", "People need to find you. It also turns on the map.", prompt="Our address is ", weight=3)
    if not ct.get("phone"):
        add("phone", "missing", "Add a phone number", "Without it, WhatsApp ordering can't work.", prompt="New phone number ", weight=3)
    if not ct.get("instagram"):
        add("instagram", "missing", "Link your Instagram", "Bakeries live on Instagram. Link it so visitors can follow you.",
            prompt="Our Instagram is @", weight=1)
    if not d["offers"]:
        add("offers", "opportunity", "Run an offer", "Sites with a live offer get more enquiries. I can suggest a few.", action="offers", weight=2)
    if not any(i.get("tags") for i in menu):
        add("labels", "opportunity", "Label your best sellers", "Mark a best seller or eggless items so they stand out.",
            prompt=f"Mark {menu[0]['name']} as bestseller" if menu else None, weight=1)
    for dt, name, idea in upcoming():
        days = (dt - today()).days
        when = "today" if days == 0 else "tomorrow" if days == 1 else f"in {days} days"
        add(f"occasion_{name}", "opportunity", f"{name} is {when}", f"Good time for {idea}. Want me to draft an offer?",
            action="offers", weight=3 if days <= 10 else 2)
    if unanswered:
        add("questions", "customer", f"{len(unanswered)} customer question(s) I couldn't answer",
            "Recent: " + "; ".join(f"“{q[:60]}”" for q in unanswered[:3]) + ". Add the answers to your FAQ.", action="inbox", weight=3)

    checks = 8
    missing = len([i for i in items if i["kind"] == "missing"])
    score = max(30, round(100 * (checks - min(missing, checks)) / checks))
    items.sort(key=lambda x: -x["weight"])
    return {"score": score, "items": items}


# ---------------------------------------------------------------------------
# AI design review (optional, on demand)
# ---------------------------------------------------------------------------

def review(doc: dict) -> tuple[list[dict], str]:
    summary = {
        "business": doc["data"]["business"], "sections": [(s["id"], s["variant"], s.get("hidden", False)) for s in doc["sections"]],
        "hero": {k: v for k, v in doc["content"].get("hero", {}).items() if k != "image"},
        "menu": [(i["name"], i.get("price"), bool(i.get("description")), i.get("tags")) for i in doc["data"]["menu"]],
        "offers": len(doc["data"]["offers"]), "faqs": len(doc["data"]["faqs"]), "today": today().isoformat(),
    }
    system = (
        "You are a sharp, kind website consultant for small food businesses in India. Review this website summary "
        "and suggest the 3 most valuable improvements (content, layout, offers, or missing info). Be specific to THIS "
        "business. Each suggestion must be something the owner can approve in one tap, phrased as an instruction the "
        "assistant can execute. Never invent facts. "
        'JSON only: {"suggestions": [{"title": str (max 50 chars), "why": str (max 140 chars), "instruction": str}]}'
    )
    try:
        out = chat_json(system, json.dumps(summary, ensure_ascii=False), model=SMART_MODEL, temperature=0.6, max_tokens=700)
    except AIUnavailable:
        return [], "offline"
    res = []
    for s in out.get("suggestions") or []:
        if isinstance(s, dict) and s.get("title") and s.get("instruction"):
            res.append({"title": str(s["title"])[:60], "why": str(s.get("why") or "")[:180], "instruction": str(s["instruction"])[:240]})
    return res[:3], "groq"


# ---------------------------------------------------------------------------
# Offer ideas
# ---------------------------------------------------------------------------

def _rupees(x: float) -> int:
    return int(round(x / 10.0) * 10)


def offer_ideas(doc: dict, goal: str) -> tuple[list[dict], str]:
    menu = [i for i in doc["data"]["menu"] if i.get("available", True)]
    t = today()
    occ = upcoming(30)
    system = (
        "You are a marketing assistant for a small bakery or food business in India. Suggest 3 realistic offers "
        "that use ONLY items on this menu with their real prices. Keep discounts modest (5-20%) and make the maths "
        "right. Give each a clear end date after today. "
        f"Today is {t.isoformat()}. "
        'JSON only: {"offers": [{"title": str (max 50 chars), "description": str (max 140 chars), "badge": str (max 14 chars), '
        '"ends_on": "YYYY-MM-DD", "why": str (max 100 chars)}]}'
    )
    payload = {"goal": goal, "menu": [(i["name"], i.get("price"), i["category"]) for i in menu],
               "upcoming_occasions": [(o[0].isoformat(), o[1]) for o in occ]}
    try:
        out = chat_json(system, json.dumps(payload, ensure_ascii=False), model=SMART_MODEL, temperature=0.8, max_tokens=700)
        res = [o for o in out.get("offers") or [] if isinstance(o, dict) and o.get("title")]
        if res:
            return [{k: str(o.get(k) or "")[:160] for k in ("title", "description", "badge", "ends_on", "why")} for o in res[:3]], "groq"
    except AIUnavailable:
        pass

    # Offline ideas built from the real menu and calendar
    ideas: list[dict] = []
    priced = [i for i in menu if i.get("price")]
    week_end = t + timedelta(days=(6 - t.weekday()) or 7)
    if occ:
        dt, name, idea = occ[0]
        cake = next((i for i in priced if i["category"] == "Cakes"), priced[0] if priced else None)
        ideas.append({"title": f"{name} pre-orders open", "badge": "Pre-order",
                      "description": f"Pre-order {cake['name'] if cake else 'your cake'} for {name}" + (f" and get 10% off (₹{_rupees(cake['price'] * 0.9)} instead of ₹{int(cake['price'])})." if cake else "."),
                      "ends_on": (dt - timedelta(days=1)).isoformat(), "why": f"{name} is coming up; people plan cakes ahead."})
    small = sorted([i for i in priced if i["price"] <= 150], key=lambda i: i["price"])
    if small:
        it = small[0]
        box = _rupees(it["price"] * 6 * 0.9)
        ideas.append({"title": f"Box of 6 {it['name']}", "badge": "Save 10%",
                      "description": f"Six {it['name']} for ₹{box} (usually ₹{int(it['price'] * 6)}). Perfect for sharing.",
                      "ends_on": week_end.isoformat(), "why": "Bundles raise the order value without deep discounts."})
    if len(priced) >= 2:
        a, b = priced[0], priced[1]
        combo = _rupees((a["price"] + b["price"]) * 0.9)
        ideas.append({"title": f"{a['name']} + {b['name']} combo", "badge": "Combo",
                      "description": f"Get both for ₹{combo} on weekdays (usually ₹{int(a['price'] + b['price'])}).",
                      "ends_on": (t + timedelta(days=14)).isoformat(), "why": "Gives weekday regulars a reason to try something new."})
    return ideas[:3], "offline"


# ---------------------------------------------------------------------------
# WhatsApp + social copy
# ---------------------------------------------------------------------------

def promo_copy(doc: dict, subject: str, site_url: str) -> tuple[dict, str]:
    biz = doc["data"]["business"]
    menu = doc["data"]["menu"]
    system = (
        "You write short marketing copy for a small bakery or food business in India, in its own voice. "
        "Use ONLY the facts given. No invented claims. Keep it human, not salesy. "
        'JSON only: {"whatsapp": str (max 400 chars, can use line breaks, 1-2 emoji ok), '
        '"instagram": str (max 500 chars, a hook line then 2-3 lines), "hashtags": [str] (max 8, no #), '
        '"google_post": str (max 300 chars, plain)}'
    )
    payload = {"business": biz.get("name"), "location": biz.get("location"), "about": subject,
               "menu": [(i["name"], i.get("price")) for i in menu[:10]], "order_link": site_url, "main_action": biz.get("action")}
    try:
        out = chat_json(system, json.dumps(payload, ensure_ascii=False), model=FAST_MODEL, temperature=0.85, max_tokens=700)
        if out.get("whatsapp"):
            return {"whatsapp": str(out["whatsapp"])[:600], "instagram": str(out.get("instagram") or "")[:700],
                    "hashtags": [str(h).lstrip("#")[:30] for h in (out.get("hashtags") or [])][:8],
                    "google_post": str(out.get("google_post") or "")[:400]}, "groq"
    except AIUnavailable:
        pass
    name, loc = biz.get("name", ""), biz.get("location") or ""
    tag = "".join(w.capitalize() for w in name.replace("&", "and").split())
    city = "".join((loc or "").split())
    return {
        "whatsapp": f"Hi! {subject} at {name}.\n\nOrder or ask anything here: {site_url}\n\nSee you soon 🧁",
        "instagram": f"{subject}.\n\nFresh from {name}{' in ' + loc if loc else ''}. Tap the link in bio to order.",
        "hashtags": [h for h in [tag, f"{city}Bakery" if city else "", "HomeBaker", "FreshBakes", "CakeOrders", f"{city}Food" if city else "Foodie"] if h],
        "google_post": f"{subject}. Visit {name}{' in ' + loc if loc else ''} or order online: {site_url}",
    }, "offline"
