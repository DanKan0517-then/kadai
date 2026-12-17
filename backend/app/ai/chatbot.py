"""Customer assistant on the published site. Answers only from the business's real data
and turns order/enquiry conversations into leads for the owner."""

from __future__ import annotations

import json
import re
from datetime import timedelta

from .groq_client import AIUnavailable, FAST_MODEL, chat_json
from .updates import WEEKDAYS, today

DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


def _price(p) -> str:
    return "price on request" if p is None else f"₹{int(p) if float(p).is_integer() else p}"


def _fmt_time(t: str) -> str:
    h, m = map(int, t.split(":"))
    suffix = "am" if h < 12 else "pm"
    h12 = h % 12 or 12
    return f"{h12}{':%02d' % m if m else ''}{suffix}"


def day_status(doc: dict, d) -> str:
    sp = next((s for s in doc["data"]["special_hours"] if s["date"] == d.isoformat()), None)
    if sp:
        return ("closed" if sp["closed"] else f"open {_fmt_time(sp['from'])}–{_fmt_time(sp['to'])}") + (f" ({sp['note']})" if sp.get("note") else "")
    h = doc["data"]["hours"].get(DAY_KEYS[d.weekday()], {})
    return f"open {_fmt_time(h['from'])}–{_fmt_time(h['to'])}" if h.get("open") else "closed"


def facts(doc: dict) -> dict:
    d = doc["data"]
    t = today()
    return {
        "business": d["business"].get("name"), "location": d["business"].get("location"), "today": f"{WEEKDAYS[t.weekday()]} {t.isoformat()}",
        "menu": [{"name": i["name"], "price": i.get("price"), "category": i["category"], "description": i.get("description", ""),
                  "labels": i.get("tags", []), "available_today": i.get("available", True)} for i in d["menu"]],
        "next_7_days": {(t + timedelta(days=k)).strftime("%a %d %b"): day_status(doc, t + timedelta(days=k)) for k in range(7)},
        "weekly_hours": {k: (f"{v['from']}-{v['to']}" if v.get("open") else "closed") for k, v in d["hours"].items()},
        "offers": [{"title": o["title"], "details": o.get("description"), "ends": o.get("ends_on")} for o in d["offers"] if o.get("active", True)],
        "delivery": d["delivery"], "custom_orders": d.get("custom_orders"),
        "contact": {k: v for k, v in d["contact"].items() if k in ("phone", "address", "instagram")},
        "faqs": [{"q": f["q"], "a": f["a"]} for f in d["faqs"]],
    }


def reply_ai(doc: dict, history: list[dict]) -> dict:
    system = (
        "You are the friendly assistant on a small bakery/food business website, chatting with a customer. "
        "Answer ONLY using the business facts provided. If something isn't in the facts (e.g. ingredients not listed, "
        "allergens, a policy), say you're not sure and that you'll pass the question to the owner; set unanswered=true. "
        "Never invent prices, items, timings or ingredients. Use ₹ for prices. Keep replies to 1-3 short sentences, warm and natural. "
        "If the customer wants to order or book a custom cake: collect items with quantities, their name, phone number, "
        "pickup or delivery, and the date. Ask for what's missing, one or two things at a time. When you have name, phone "
        "and what they want, set ready=true and confirm that the owner will contact them to confirm. "
        "JSON only: {\"reply\": str, \"intent\": \"info\"|\"order\"|\"custom_cake\"|\"enquiry\"|\"other\", \"unanswered\": bool, "
        "\"ready\": bool, \"lead\": {\"name\": str, \"phone\": str, \"items\": [{\"name\": str, \"qty\": int}], "
        "\"fulfilment\": \"pickup\"|\"delivery\", \"date\": str, \"message\": str} | null}"
    )
    msgs = [{"role": m["role"], "content": str(m["content"])[:600]} for m in history[-10:] if m.get("role") in ("user", "assistant")]
    user = json.dumps({"facts": facts(doc), "conversation": msgs}, ensure_ascii=False)
    out = chat_json(system, user, model=FAST_MODEL, temperature=0.3, max_tokens=500)
    lead = out.get("lead") if isinstance(out.get("lead"), dict) else None
    return {"reply": str(out.get("reply") or "")[:600], "intent": out.get("intent") or "info", "unanswered": bool(out.get("unanswered")),
            "ready": bool(out.get("ready")) and bool(lead), "lead": lead, "actions": [], "source": "groq"}


# ---------------------------------------------------------------------------
# Offline assistant: keyword intents over the same facts
# ---------------------------------------------------------------------------

def _find_items(doc: dict, q: str) -> list[dict]:
    words = set(re.findall(r"[a-z]+", q.lower()))
    words |= {w[:-1] for w in words if w.endswith("s")}
    hits = []
    for it in doc["data"]["menu"]:
        name_words = set(re.findall(r"[a-z]+", it["name"].lower())) - {"cake", "the", "and", "with", "of"}
        if name_words and (name_words & words):
            hits.append((len(name_words & words), it))
    hits.sort(key=lambda h: -h[0])
    return [h[1] for h in hits[:3]]


def _join(names: list[str]) -> str:
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]


def reply_offline(doc: dict, history: list[dict]) -> dict:
    q = str(history[-1]["content"]).lower() if history else ""
    d = doc["data"]
    t = today()
    out = {"reply": "", "intent": "info", "unanswered": False, "ready": False, "lead": None, "actions": [], "source": "offline"}
    items = _find_items(doc, q)

    if re.search(r"\b(hi|hello|hey|vanakkam|namaste)\b", q) and len(q.split()) <= 3:
        out["reply"] = f"Hi! I can help with the menu, prices, timings and orders at {d['business'].get('name')}. What are you looking for?"
    elif re.search(r"\b(order|buy|book|reserve|want to get|i want|i'd like|need)\b", q) and not re.search(r"\bhow\b", q):
        out.update(intent="order", reply="Lovely! Tap below to pick items and send your order. The owner will confirm on WhatsApp.",
                   actions=[{"type": "open_order", "label": "Start my order"}])
    elif re.search(r"custom|birthday|anniversary|wedding|theme cake|design", q):
        co = d.get("custom_orders") or {}
        out.update(intent="custom_cake", reply=(f"Yes, we make custom cakes. {co.get('notice')}." if co.get("notice") else "Yes, we make custom cakes.")
                   + " Tell us the date and flavour and we'll get back to you.", actions=[{"type": "open_custom", "label": "Enquire about a cake"}])
    elif re.search(r"\b(open|close|closing|timing|timings|hours|time)\b|\bwhen\b", q):
        when = t + timedelta(days=1) if "tomorrow" in q else t
        if when != t:
            out["reply"] = f"Tomorrow we're {day_status(doc, when)}."
        else:
            out["reply"] = f"Today's hours: {day_status(doc, t).replace('open ', '')}. Tomorrow: {day_status(doc, t + timedelta(days=1)).replace('open ', '')}."
    elif re.search(r"\b(where|address|location|located|directions|map)\b", q):
        a = d["contact"].get("address")
        out["reply"] = f"We're at {a}." if a else "I don't have our address here yet. I've passed your question to the owner."
        out["unanswered"] = not a
    elif re.search(r"deliver|delivery|home delivery|swiggy|zomato", q):
        dl = d["delivery"]
        out["reply"] = (f"Yes! {dl.get('note')}." if dl.get("available") else (f"{dl.get('note')}." if dl.get("note") else "Right now it's pickup only."))
    elif re.search(r"egg|eggless|vegan|veg\b|vegetarian", q) or (items and re.search(r"price|cost|how much|rate|₹|rs\b", q)):
        parts = []
        if items and re.search(r"price|cost|how much|rate|₹|rs\b", q):
            parts.append(". ".join(f"{i['name']} is {_price(i.get('price'))}" + ("" if i.get("available", True) else " (sold out today)") for i in items))
            out["actions"] = [{"type": "open_order", "label": "Order now"}]
        if re.search(r"egg|eggless|vegan|veg\b|vegetarian", q):
            if items:
                yes = [i["name"] for i in items if "eggless" in i.get("tags", [])]
                unsure = [i["name"] for i in items if "eggless" not in i.get("tags", [])]
                if yes:
                    parts.append(f"{_join(yes)} {'is' if len(yes) == 1 else 'are'} eggless")
                if unsure and not yes:
                    parts.append(f"I'm not sure if {_join(unsure)} {'is' if len(unsure) == 1 else 'are'} eggless, so I've asked the owner to confirm")
                    out["unanswered"] = True
            else:
                eggless = [i["name"] for i in d["menu"] if "eggless" in i.get("tags", [])]
                if eggless:
                    parts.append(f"Eggless options: {', '.join(eggless)}")
                else:
                    parts.append("I'm not sure about that, so I've passed your question to the owner")
                    out["unanswered"] = True
        out["reply"] = ". ".join(p.rstrip(".") for p in parts) + "."
    elif re.search(r"ingredient|contain|made with|allerg|nut|gluten|sugar", q):
        if items and items[0].get("description"):
            out["reply"] = f"{items[0]['name']}: {items[0]['description']} For allergy details I've asked the owner to confirm."
        else:
            out["reply"] = "I don't have ingredient details for that. I've passed your question to the owner so they can tell you exactly."
        out["unanswered"] = True
    elif items:
        lines = [f"{i['name']} is {_price(i.get('price'))}" + ("" if i.get("available", True) else " (sold out today)") for i in items]
        out["reply"] = ". ".join(lines) + "."
        out["actions"] = [{"type": "open_order", "label": "Order now"}]
    elif re.search(r"\b(menu|price|prices|cost|how much|rate|items)\b|what (?:do|all) you (?:have|sell|make)|what's (?:there|available)", q):
        top = [f"{i['name']} {_price(i.get('price'))}" for i in d["menu"] if i.get("available", True)][:6]
        out["reply"] = "Here's what we have: " + ", ".join(top) + "."
        out["actions"] = [{"type": "open_order", "label": "Start my order"}]
    elif re.search(r"offer|discount|deal|sale", q):
        offers = [o["title"] for o in d["offers"] if o.get("active", True)]
        out["reply"] = ("Current offers: " + "; ".join(offers) + ".") if offers else "No offers running right now, but everything is worth it!"
    elif re.search(r"phone|call|contact|whatsapp|number", q):
        ph = d["contact"].get("phone")
        out["reply"] = f"You can call or WhatsApp us on {ph}." if ph else "I've passed your message to the owner."
    else:
        out["reply"] = "I'm not sure about that one. I've passed your question to the owner, and they'll get back to you."
        out["unanswered"] = True
    return out


def reply(doc: dict, history: list[dict]) -> dict:
    try:
        r = reply_ai(doc, history)
        if r["reply"]:
            return r
    except AIUnavailable:
        pass
    return reply_offline(doc, history)
