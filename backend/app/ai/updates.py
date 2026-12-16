"""Owner messages ("add chocolate truffle cake for 650", "closed tomorrow") -> edit ops.

Groq path: the model sees a compact snapshot of the site + an op catalogue and
returns JSON ops. Offline path: a rule-based parser for the most common updates.
Either way the ops go through the same validator before anything is shown.
"""

from __future__ import annotations

import json
import os
import re
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from ..site.ops import find_item
from .groq_client import SMART_MODEL, AIUnavailable, chat_json

TZ = ZoneInfo(os.getenv("BUSINESS_TZ", "Asia/Kolkata"))
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]


def today() -> date:
    return datetime.now(TZ).date()


OP_CATALOGUE = """
Ops (use exactly these shapes):
{"op":"menu.add","item":{"name":str,"price":number|null,"description":str,"category":str,"tags":[str]}}
{"op":"menu.update","item":"<existing item name or id>","fields":{"price":number,"available":bool,"name":str,"description":str,"tags":[str],"featured":bool}}
{"op":"menu.remove","item":"<existing item name or id>"}
{"op":"hours.set","day":"mon|tue|wed|thu|fri|sat|sun","open":bool,"from":"HH:MM","to":"HH:MM"}
{"op":"special_hours.add","date":"YYYY-MM-DD","closed":bool,"from":"HH:MM"|null,"to":"HH:MM"|null,"note":str}
{"op":"special_hours.remove","date":"YYYY-MM-DD"}
{"op":"offer.add","offer":{"title":str,"description":str,"badge":str,"ends_on":"YYYY-MM-DD"|null}}
{"op":"offer.remove","title":"<existing offer title>"}
{"op":"contact.update","fields":{"phone":str,"address":str,"instagram":str,"email":str}}
{"op":"delivery.update","available":bool,"note":str}
{"op":"faq.add","q":str,"a":str}
{"op":"content.update","section":"hero|story|menu|custom_cakes|gallery|visit|cta_band","fields":{...}}
{"op":"section.toggle","section":"<section id>","hidden":bool}
{"op":"theme.update","fields":{"hue":0-360,"mode":"light|dark","radius":"sharp|soft|round"}}
Item tags allowed: bestseller, eggless, new, signature, vegan, seasonal.
"""


def snapshot(doc: dict) -> dict:
    d = doc["data"]
    return {
        "menu": [{"id": i["id"], "name": i["name"], "price": i["price"], "available": i.get("available", True), "category": i["category"]} for i in d["menu"]],
        "offers": [{"title": o["title"], "ends_on": o.get("ends_on")} for o in d["offers"]],
        "special_hours": d["special_hours"],
        "hours": d["hours"],
        "contact": d["contact"],
        "delivery": d["delivery"],
        "sections": [s["id"] for s in doc["sections"]],
    }


def parse_with_ai(message: str, doc: dict) -> dict:
    t = today()
    system = (
        "You are the business assistant inside a website builder for a small business owner. "
        "Turn the owner's message into precise edit operations on their website data. "
        f"Today is {t.isoformat()} ({WEEKDAYS[t.weekday()].capitalize()}), timezone India. Resolve words like "
        "'tomorrow', 'this Sunday', 'till Friday' into exact dates. Prices are in rupees. "
        "Only change what the owner asked. Never invent prices or facts. If an item they mention isn't on the menu "
        "and they're changing it, ask a short clarifying question instead of guessing. "
        "If they only asked a question, answer it from the site data with no ops. "
        f"{OP_CATALOGUE}"
        'Reply with JSON only: {"reply": "one or two short sentences to the owner", "ops": [...], '
        '"summary": "short title of the change, e.g. Add Chocolate truffle cake", "clarify": null or "question"}'
    )
    user = json.dumps({"message": message, "site": snapshot(doc)}, ensure_ascii=False)
    out = chat_json(system, user, model=SMART_MODEL, temperature=0.2, max_tokens=900)
    ops = [o for o in out.get("ops") or [] if isinstance(o, dict) and o.get("op")]
    return {"reply": str(out.get("reply") or "")[:400], "ops": ops, "summary": str(out.get("summary") or "")[:120],
            "clarify": out.get("clarify") or None, "source": "groq"}


# ---------------------------------------------------------------------------
# Offline parser
# ---------------------------------------------------------------------------

def parse_date(text: str, base: date | None = None) -> date | None:
    t = text.lower()
    base = base or today()
    if "day after tomorrow" in t:
        return base + timedelta(days=2)
    if "tomorrow" in t or "tmrw" in t or "tmr" in t:
        return base + timedelta(days=1)
    if "today" in t or "tonight" in t:
        return base
    m = re.search(r"\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s+)?(" + "|".join(MONTHS) + r")[a-z]*", t) or None
    if m:
        day, mon = int(m.group(1)), MONTHS.index(m.group(2)) + 1
    else:
        m = re.search(r"\b(" + "|".join(MONTHS) + r")[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b", t)
        if m:
            mon, day = MONTHS.index(m.group(1)) + 1, int(m.group(2))
        else:
            m = re.search(r"\b(\d{1,2})[/-](\d{1,2})\b", t)
            day, mon = (int(m.group(1)), int(m.group(2))) if m else (None, None)
    if day and mon:
        try:
            d = date(base.year, mon, day)
            return d if d >= base else date(base.year + 1, mon, day)
        except ValueError:
            return None
    for i, w in enumerate(WEEKDAYS):
        if re.search(rf"\b{w[:3]}(?:{w[3:]})?\b", t):
            delta = (i - base.weekday()) % 7
            return base + timedelta(days=delta or 7) if "next" in t or delta == 0 and "this" not in t else base + timedelta(days=delta)
    return None


def _time(h: str, ampm: str | None) -> str | None:
    hh, mm = (h.split(":") + ["00"])[:2]
    try:
        hh_i = int(hh)
    except ValueError:
        return None
    if ampm == "pm" and hh_i < 12:
        hh_i += 12
    if ampm == "am" and hh_i == 12:
        hh_i = 0
    return f"{hh_i:02d}:{int(mm):02d}" if 0 <= hh_i < 24 else None


_MONEY = r"(?:rs\.?|₹|inr)?\s*(\d+(?:\.\d+)?)\s*(?:rs\.?|rupees|/-|₹)?"


def parse_offline(message: str, doc: dict) -> dict:
    msg = message.strip().rstrip(".!")
    t = msg.lower()
    ops: list[dict] = []
    summary = ""

    # Closed / special hours
    if re.search(r"\b(closed|holiday|shut|not open|won't open|will not open|leave)\b", t):
        d = parse_date(t)
        if d:
            note = ""
            m = re.search(r"\bfor ([a-z][a-z '&-]{2,40})$", t)
            if m and not parse_date(m.group(1)):
                note = m.group(1).strip().capitalize()
            ops.append({"op": "special_hours.add", "date": d.isoformat(), "closed": True, "note": note})
            summary = f"Closed on {d.strftime('%a %d %b')}"
            return {"reply": f"Got it. I'll show you as closed on {d.strftime('%A, %d %B')}" + (f" ({note})" if note else "") + ".",
                    "ops": ops, "summary": summary, "clarify": None, "source": "offline"}
        return {"reply": "", "ops": [], "summary": "", "clarify": "Which day will you be closed?", "source": "offline"}

    # Special opening hours: "open 10am to 6pm tomorrow"
    m = re.search(r"open(?:ing)?\s+(?:from\s+)?(\d{1,2}(?::\d{2})?)\s*(am|pm)?\s*(?:to|till|-|until)\s*(\d{1,2}(?::\d{2})?)\s*(am|pm)?", t)
    if m:
        d = parse_date(t)
        f, to = _time(m.group(1), m.group(2)), _time(m.group(3), m.group(4) or "pm")
        if d and f and to:
            ops.append({"op": "special_hours.add", "date": d.isoformat(), "closed": False, "from": f, "to": to, "note": "Special hours"})
            return {"reply": f"Updated: open {f}–{to} on {d.strftime('%A, %d %B')}.", "ops": ops, "summary": f"Special hours {d.strftime('%d %b')}",
                    "clarify": None, "source": "offline"}

    # Offer: "20% off on cakes till friday"
    m = re.search(r"(\d{1,2})\s*%\s*off(?:\s+on)?\s+(.+?)(?:\s+(?:till|until|through|thru|up to|before)\s+(.+))?$", t)
    if m:
        pct, what, until = m.group(1), m.group(2).strip(), m.group(3)
        ends = parse_date(until) if until else None
        title = f"{pct}% off {what}"
        ops.append({"op": "offer.add", "offer": {"title": title[0].upper() + title[1:], "description": "", "badge": f"{pct}% off",
                                                 "ends_on": ends.isoformat() if ends else None}})
        return {"reply": f"Offer ready: {title}" + (f", ending {ends.strftime('%A %d %B')}." if ends else "."), "ops": ops,
                "summary": title, "clarify": None, "source": "offline"}

    # Remove offers
    if re.search(r"\b(remove|end|stop)\b.*\boffer", t):
        offers = doc["data"]["offers"]
        if offers:
            ops = [{"op": "offer.remove", "id": o["id"]} for o in offers]
            return {"reply": f"Removing {len(offers)} offer(s).", "ops": ops, "summary": "Remove offers", "clarify": None, "source": "offline"}

    # Add item: "add chocolate truffle cake for 650 rupees"
    m = re.search(r"\b(?:add|new item|introduce|launch|we now (?:have|sell))\s+(?:a |an |new |the )?(.+?)\s+(?:for|at|@|priced at|price|-|costing)\s*" + _MONEY + r"(.*)$", t)
    if m:
        name = re.sub(r"\s+(?:to|on) (?:the )?menu$", "", m.group(1)).strip()
        name = " ".join(w if w.isupper() else w.capitalize() if i == 0 else w for i, w in enumerate(name.split()))
        rest = m.group(3)
        tags = ["eggless"] if "eggless" in t else []
        if "new" in t:
            tags.append("new")
        ops.append({"op": "menu.add", "item": {"name": name, "price": float(m.group(2)), "description": "", "tags": tags}})
        if "per kg" in rest or "/kg" in rest:
            ops[-1]["item"]["description"] = "Per kg"
        return {"reply": f"Adding {name} at ₹{m.group(2).rstrip('0').rstrip('.') if '.' in m.group(2) else m.group(2)}. I picked a photo for it, you can change it later.",
                "ops": ops, "summary": f"Add {name}", "clarify": None, "source": "offline"}

    # Remove item
    m = re.search(r"\b(?:remove|delete|take off|drop|discontinue)\s+(?:the\s+)?(.+?)(?:\s+from (?:the )?menu)?$", t)
    if m:
        it = find_item(doc, m.group(1))
        if it:
            return {"reply": f"Removing {it['name']} from the menu.", "ops": [{"op": "menu.remove", "item": it["id"]}],
                    "summary": f"Remove {it['name']}", "clarify": None, "source": "offline"}
        return {"reply": "", "ops": [], "summary": "", "clarify": f"I couldn't find \"{m.group(1)}\" on your menu. Which item did you mean?", "source": "offline"}

    # Sold out / back in stock
    m = re.search(r"(.+?)\s+(?:is|are)?\s*(sold out|out of stock|not available|finished|over|unavailable)", t)
    if m:
        it = find_item(doc, re.sub(r"^(?:the|our)\s+", "", m.group(1)))
        if it:
            return {"reply": f"Marking {it['name']} as sold out. Say \"{it['name']} is back\" when it's available again.",
                    "ops": [{"op": "menu.update", "item": it["id"], "fields": {"available": False}}], "summary": f"{it['name']} sold out",
                    "clarify": None, "source": "offline"}
    m = re.search(r"(.+?)\s+(?:is|are)\s+(?:back|available again|in stock)", t)
    if m:
        it = find_item(doc, re.sub(r"^(?:the|our)\s+", "", m.group(1)))
        if it:
            return {"reply": f"{it['name']} is available again.", "ops": [{"op": "menu.update", "item": it["id"], "fields": {"available": True}}],
                    "summary": f"{it['name']} back in stock", "clarify": None, "source": "offline"}

    # Price change: "croissants are 90 now", "change brownie price to 70", "brownie 70"
    m = (re.search(r"(?:change|update|set|make)\s+(?:the\s+)?(?:price of\s+)?(.+?)\s+(?:price\s+)?(?:to|=)\s*" + _MONEY, t)
         or re.search(r"(.+?)\s+(?:price\s+)?(?:is|are|costs?|now|=)\s+(?:now\s+)?" + _MONEY + r"(?:\s+now)?$", t)
         or re.search(r"^(.+?)\s+" + _MONEY + r"$", t))
    if m:
        it = find_item(doc, re.sub(r"^(?:the|our|price of)\s+", "", m.group(1)).replace(" price", ""))
        if it:
            return {"reply": f"Updating {it['name']} to ₹{m.group(2)}.", "ops": [{"op": "menu.update", "item": it["id"], "fields": {"price": float(m.group(2))}}],
                    "summary": f"{it['name']} → ₹{m.group(2)}", "clarify": None, "source": "offline"}
        return {"reply": "", "ops": [], "summary": "", "clarify": f"I couldn't find \"{m.group(1)}\" on the menu. Want me to add it as a new item?", "source": "offline"}

    # Delivery
    if re.search(r"\b(we (now )?deliver|home delivery|started delivery|delivery available)", t):
        return {"reply": "Noted, I'll show that you deliver.", "ops": [{"op": "delivery.update", "available": True, "note": msg[:150]}],
                "summary": "Delivery available", "clarify": None, "source": "offline"}
    if re.search(r"\b(no delivery|stopped delivery|don't deliver|do not deliver)", t):
        return {"reply": "Noted, delivery is off.", "ops": [{"op": "delivery.update", "available": False, "note": "Pickup only"}],
                "summary": "Delivery off", "clarify": None, "source": "offline"}

    # Labels: "mark brownie as bestseller / eggless"
    m = re.search(r"(?:mark|tag|label)\s+(?:the\s+)?(.+?)\s+as\s+(?:a\s+|an\s+)?(best ?seller|eggless|new|signature|vegan|seasonal)", t)
    if m:
        it = find_item(doc, m.group(1))
        tag = m.group(2).replace(" ", "")
        if it:
            tags = sorted(set(it.get("tags", [])) | {tag})
            return {"reply": f"Labelled {it['name']} as {tag}.", "ops": [{"op": "menu.update", "item": it["id"], "fields": {"tags": tags}}],
                    "summary": f"{it['name']}: {tag}", "clarify": None, "source": "offline"}

    m = re.search(r"(?:our |new |the )?address is\s+(.{6,180})$", msg, flags=re.I)
    if m:
        return {"reply": "Address updated. The map on your site will use it.", "ops": [{"op": "contact.update", "fields": {"address": m.group(1).strip()}}],
                "summary": "Update address", "clarify": None, "source": "offline"}
    m = re.search(r"instagram (?:is|handle is|:)?\s*@?([A-Za-z0-9_.]{2,30})", msg, flags=re.I)
    if m:
        return {"reply": f"Linked @{m.group(1)}.", "ops": [{"op": "contact.update", "fields": {"instagram": m.group(1)}}],
                "summary": "Link Instagram", "clarify": None, "source": "offline"}

    # Contact
    m = re.search(r"(?:new|change|update)\s+(?:phone|number|mobile)(?:\s+number)?\s+(?:to\s+|is\s+)?([+\d][\d\s-]{6,18})", t)
    if m:
        return {"reply": f"Updating your phone to {m.group(1).strip()}.", "ops": [{"op": "contact.update", "fields": {"phone": m.group(1).strip()}}],
                "summary": "Update phone", "clarify": None, "source": "offline"}

    return {"reply": "", "ops": [], "summary": "", "source": "offline",
            "clarify": "I can update prices, add or remove items, mark things sold out, set holidays and add offers. Try: \"Add chocolate truffle cake for 650\" or \"We're closed tomorrow\"."}


def interpret(message: str, doc: dict) -> dict:
    try:
        out = parse_with_ai(message, doc)
        if out["ops"] or out["clarify"] or out["reply"]:
            return out
    except AIUnavailable:
        pass
    return parse_offline(message, doc)
