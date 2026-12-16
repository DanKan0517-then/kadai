"""Small, typed edit operations on the site document.

The AI never rewrites the site. It proposes a list of these ops; code validates
and applies them, producing a human-readable diff for the preview card.
"""

from __future__ import annotations

import difflib
import re
from copy import deepcopy
from typing import Any

from . import images as I
from .generator import category_for, new_id, parse_price
from .schema import FONTS, ITEM_TAGS, SECTION_LABELS, VARIANTS, validate_doc

DAYS = {"mon": "Monday", "tue": "Tuesday", "wed": "Wednesday", "thu": "Thursday", "fri": "Friday", "sat": "Saturday", "sun": "Sunday"}
_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# Which ops count as daily "data" updates (go live immediately if the site is published)
DATA_OPS = {"menu.add", "menu.update", "menu.remove", "hours.set", "special_hours.add", "special_hours.remove",
            "offer.add", "offer.remove", "contact.update", "delivery.update", "faq.add", "faq.remove"}

EDITABLE_CONTENT = {
    "hero": ["eyebrow", "headline", "subheadline", "cta_secondary"],
    "story": ["eyebrow", "title", "body"],
    "menu": ["eyebrow", "title", "intro"],
    "custom_cakes": ["eyebrow", "title", "body", "cta"],
    "gallery": ["title", "subtitle"],
    "offers": ["title"],
    "visit": ["title", "note"],
    "faq": ["title"],
    "cta_band": ["title", "body"],
}


class OpError(ValueError):
    pass


def _price_str(p) -> str:
    return "—" if p is None else f"₹{int(p) if float(p).is_integer() else p}"


def find_item(doc: dict, ref: str | None) -> dict | None:
    """Find a menu item by id or (fuzzy) name."""
    if not ref:
        return None
    menu = doc["data"]["menu"]
    for it in menu:
        if it["id"] == ref:
            return it
    r = ref.lower().strip()
    for it in menu:
        if it["name"].lower() == r:
            return it
    contains = [it for it in menu if r in it["name"].lower() or it["name"].lower() in r]
    if len(contains) == 1:
        return contains[0]

    def words(s: str) -> set[str]:
        ws = set(re.findall(r"[a-z]+", s.lower())) - {"the", "a", "an", "of", "and", "our", "price", "cake"}
        return {w[:-2] if w.endswith("ies") else w[:-1] if w.endswith("s") and len(w) > 3 else w for w in ws}

    rw = words(r)
    if rw:
        by_words = [it for it in menu if rw <= words(it["name"])]
        if len(by_words) == 1:
            return by_words[0]
    names = [it["name"].lower() for it in menu]
    close = difflib.get_close_matches(r, names, n=1, cutoff=0.72)
    if close:
        return menu[names.index(close[0])]
    return None


def _section(doc: dict, sid: str) -> dict:
    s = next((s for s in doc["sections"] if s["id"] == sid), None)
    if not s:
        raise OpError(f"There's no {sid} section on the site.")
    return s


def apply(doc: dict, ops: list[dict]) -> tuple[dict, list[dict]]:
    """Apply ops to a copy of doc. Returns (new_doc, changes). Raises OpError on invalid ops."""
    d = deepcopy(doc)
    changes: list[dict] = []

    def change(area: str, label: str, before: Any = None, after: Any = None, target: str | None = None):
        changes.append({"area": area, "label": label, "before": before, "after": after, "target": target})

    for op in ops:
        kind = op.get("op")
        data = d["data"]

        if kind == "menu.add":
            item = op.get("item") or {}
            name = str(item.get("name") or "").strip()[:60]
            if not name:
                raise OpError("New menu item needs a name.")
            if find_item(d, name) and find_item(d, name)["name"].lower() == name.lower():
                raise OpError(f"{name} is already on the menu.")
            used = {i["image"]["id"] for i in data["menu"] if i.get("image") and i["image"].get("id")}
            new = {
                "id": new_id("item"), "name": name, "price": parse_price(item.get("price")),
                "description": str(item.get("description") or "")[:140], "category": item.get("category") or category_for(name),
                "tags": [t for t in item.get("tags") or [] if t in ITEM_TAGS], "image": I.pick(f"{name} {category_for(name)}", used),
                "available": True, "featured": False,
            }
            if new["category"] not in data["categories"]:
                data["categories"].append(new["category"])
            data["menu"].append(new)
            change("Menu", f"Add {name}", None, f"{name} · {_price_str(new['price'])}", "menu")

        elif kind == "menu.update":
            it = find_item(d, op.get("item"))
            if not it:
                raise OpError(f"I couldn't find \"{op.get('item')}\" on the menu.")
            fields = op.get("fields") or {}
            for k, v in fields.items():
                if k == "price":
                    v = parse_price(v)
                    if v is None:
                        raise OpError("That price doesn't look right.")
                    change("Menu", f"{it['name']} price", _price_str(it.get("price")), _price_str(v), "menu")
                elif k == "available":
                    v = bool(v)
                    change("Menu", f"{it['name']}", "Available" if it.get("available", True) else "Sold out", "Available" if v else "Sold out", "menu")
                elif k in ("name", "description", "category"):
                    v = str(v).strip()[:140]
                    change("Menu", f"{it['name']} {k}", it.get(k), v, "menu")
                elif k == "tags":
                    v = [t for t in v if t in ITEM_TAGS]
                    change("Menu", f"{it['name']} labels", ", ".join(it.get("tags", [])) or "none", ", ".join(v) or "none", "menu")
                elif k == "featured":
                    v = bool(v)
                    change("Menu", f"{it['name']} featured", it.get("featured"), v, "menu")
                else:
                    continue
                it[k] = v
                if k == "category" and v not in data["categories"]:
                    data["categories"].append(v)

        elif kind == "menu.remove":
            it = find_item(d, op.get("item"))
            if not it:
                raise OpError(f"I couldn't find \"{op.get('item')}\" on the menu.")
            data["menu"] = [x for x in data["menu"] if x["id"] != it["id"]]
            change("Menu", f"Remove {it['name']}", f"{it['name']} · {_price_str(it.get('price'))}", None, "menu")

        elif kind == "hours.set":
            day = op.get("day")
            if day not in DAYS:
                raise OpError("Unknown day.")
            before = data["hours"].get(day, {})
            new = {"open": bool(op.get("open", True)), "from": op.get("from") or before.get("from", "09:00"), "to": op.get("to") or before.get("to", "21:00")}
            if new["open"] and not (_TIME.match(new["from"]) and _TIME.match(new["to"])):
                raise OpError("Times must look like 09:00.")
            fmt = lambda h: f"{h['from']}–{h['to']}" if h.get("open") else "Closed"  # noqa: E731
            data["hours"][day] = new
            change("Hours", DAYS[day], fmt(before), fmt(new), "visit")

        elif kind == "special_hours.add":
            date = str(op.get("date") or "")
            if not _DATE.match(date):
                raise OpError("I need a specific date for that.")
            closed = bool(op.get("closed", True))
            entry = {"id": new_id("sh"), "date": date, "closed": closed, "from": op.get("from"), "to": op.get("to"), "note": str(op.get("note") or "")[:100]}
            if not closed and not (_TIME.match(entry["from"] or "") and _TIME.match(entry["to"] or "")):
                raise OpError("Special hours need opening and closing times.")
            data["special_hours"] = [s for s in data["special_hours"] if s["date"] != date] + [entry]
            change("Hours", f"Special hours on {date}", None, ("Closed" if closed else f"{entry['from']}–{entry['to']}") + (f" · {entry['note']}" if entry["note"] else ""), "visit")

        elif kind == "special_hours.remove":
            before = [s for s in data["special_hours"] if s["id"] == op.get("id") or s["date"] == op.get("date")]
            data["special_hours"] = [s for s in data["special_hours"] if s not in before]
            for s in before:
                change("Hours", f"Special hours on {s['date']}", "Closed" if s["closed"] else f"{s['from']}–{s['to']}", None, "visit")

        elif kind == "offer.add":
            o = op.get("offer") or {}
            title = str(o.get("title") or "").strip()[:70]
            if not title:
                raise OpError("An offer needs a title.")
            ends = o.get("ends_on")
            if ends and not _DATE.match(str(ends)):
                ends = None
            new = {"id": new_id("offer"), "title": title, "description": str(o.get("description") or "")[:200],
                   "badge": str(o.get("badge") or "")[:24], "ends_on": ends, "active": True}
            data["offers"].append(new)
            change("Offers", "New offer", None, title + (f" · until {ends}" if ends else ""), "offers")

        elif kind == "offer.remove":
            o = next((x for x in data["offers"] if x["id"] == op.get("id") or x["title"].lower() == str(op.get("title", "")).lower()), None)
            if not o:
                raise OpError("I couldn't find that offer.")
            data["offers"] = [x for x in data["offers"] if x["id"] != o["id"]]
            change("Offers", "Remove offer", o["title"], None, "offers")

        elif kind == "contact.update":
            fields = op.get("fields") or {}
            for k in ("phone", "address", "instagram", "email", "whatsapp"):
                if k in fields:
                    v = bool(fields[k]) if k == "whatsapp" else str(fields[k]).strip()[:200].lstrip("@")
                    change("Contact", k.capitalize(), data["contact"].get(k), v, "visit")
                    data["contact"][k] = v

        elif kind == "delivery.update":
            before = deepcopy(data["delivery"])
            data["delivery"] = {"available": bool(op.get("available", before.get("available"))), "note": str(op.get("note", before.get("note", "")))[:160]}
            change("Delivery", "Delivery", before.get("note") or ("Yes" if before.get("available") else "No"),
                   data["delivery"]["note"] or ("Yes" if data["delivery"]["available"] else "No"), "faq")

        elif kind == "faq.add":
            q, a = str(op.get("q") or "").strip()[:160], str(op.get("a") or "").strip()[:400]
            if not q or not a:
                raise OpError("A FAQ needs a question and an answer.")
            data["faqs"].append({"id": new_id("faq"), "q": q, "a": a})
            change("FAQ", "New question", None, q, "faq")

        elif kind == "faq.remove":
            f = next((x for x in data["faqs"] if x["id"] == op.get("id")), None)
            if f:
                data["faqs"].remove(f)
                change("FAQ", "Remove question", f["q"], None, "faq")

        elif kind == "content.update":
            sid = op.get("section")
            allowed = EDITABLE_CONTENT.get(sid, [])
            sec = d["content"].setdefault(sid, {})
            for k, v in (op.get("fields") or {}).items():
                if k not in allowed:
                    continue
                v = str(v).strip()[:600]
                if v and v != sec.get(k):
                    change(SECTION_LABELS.get(sid, sid), k.replace("_", " ").capitalize(), sec.get(k), v, sid)
                    sec[k] = v

        elif kind == "section.variant":
            s = _section(d, op.get("section"))
            v = op.get("variant")
            if v not in VARIANTS.get(s["type"], []):
                raise OpError(f"{SECTION_LABELS.get(s['type'])} doesn't have a '{v}' layout.")
            if v != s["variant"]:
                change(SECTION_LABELS.get(s["type"], s["type"]), "Layout", s["variant"], v, s["id"])
                s["variant"] = v

        elif kind == "section.toggle":
            s = _section(d, op.get("section"))
            hidden = bool(op.get("hidden"))
            if hidden != s.get("hidden", False):
                change(SECTION_LABELS.get(s["type"], s["type"]), "Visibility", "Hidden" if s.get("hidden") else "Shown", "Hidden" if hidden else "Shown", s["id"])
                s["hidden"] = hidden

        elif kind == "section.move":
            s = _section(d, op.get("section"))
            i = d["sections"].index(s)
            j = i + (-1 if op.get("direction") == "up" else 1)
            if s["type"] == "hero" or j <= 0 or j >= len(d["sections"]):
                raise OpError("That section can't move further.")
            d["sections"][i], d["sections"][j] = d["sections"][j], d["sections"][i]
            change(SECTION_LABELS.get(s["type"], s["type"]), "Position", f"#{i + 1}", f"#{j + 1}", s["id"])

        elif kind == "theme.update":
            t = d["theme"]
            for k, v in (op.get("fields") or {}).items():
                if k in ("hue", "sat"):
                    v = max(0, min(360 if k == "hue" else 100, int(v)))
                elif k in ("font_heading", "font_body"):
                    if v not in FONTS:
                        continue
                elif k == "mode" and v not in ("light", "dark"):
                    continue
                elif k == "radius" and v not in ("sharp", "soft", "round"):
                    continue
                elif k not in ("mode", "radius"):
                    continue
                if t.get(k) != v:
                    change("Design", k.replace("_", " ").capitalize(), t.get(k), v, "theme")
                    t[k] = v

        elif kind == "image.set":
            target, img = str(op.get("target") or ""), op.get("image") or {}
            if not str(img.get("src", "")).startswith(("https://", "/api/assets/")):
                raise OpError("That image link isn't valid.")
            img = {"src": img["src"], "alt": str(img.get("alt") or "")[:120], "source": img.get("source", "library"), "id": img.get("id")}
            if target.startswith("menu:"):
                it = find_item(d, target[5:])
                if not it:
                    raise OpError("Menu item not found.")
                it["image"] = img
                change("Menu", f"{it['name']} photo", "old photo", "new photo", "menu")
            elif target.startswith("gallery:"):
                idx = int(target.split(":")[1])
                imgs = d["content"]["gallery"].setdefault("images", [])
                if idx >= len(imgs):
                    imgs.append(img)
                else:
                    imgs[idx] = img
                change("Gallery", f"Photo {idx + 1}", "old photo", "new photo", "gallery")
            elif target in ("hero", "story", "custom_cakes"):
                d["content"][target]["image"] = img
                change(SECTION_LABELS[target], "Photo", "old photo", "new photo", target)
            else:
                raise OpError("Unknown image spot.")

        else:
            raise OpError(f"Unknown change type: {kind}")

    return validate_doc(d), changes


def is_data_only(ops: list[dict]) -> bool:
    return all(o.get("op") in DATA_OPS for o in ops)
