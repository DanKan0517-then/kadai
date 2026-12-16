"""Validate answers per input type and turn them into short human-readable facts."""

from __future__ import annotations

import re
from typing import Any

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
DAY_LABEL = {"mon": "Mon", "tue": "Tue", "wed": "Wed", "thu": "Thu", "fri": "Fri", "sat": "Sat", "sun": "Sun"}
_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


class AnswerError(ValueError):
    pass


def _s(v: Any, limit: int) -> str:
    return str(v if v is not None else "").strip()[:limit]


def validate(slot: dict, value: Any) -> Any:
    ui, cfg = slot["ui"], slot.get("config", {})

    if ui == "text":
        text = _s(value, 2000)
        if not text:
            raise AnswerError("Please write a few words, or skip this one.")
        return text

    if ui == "this_or_that":
        ids = {o["id"] for o in cfg.get("options", [])}
        if value not in ids:
            raise AnswerError("Pick one of the two options.")
        return value

    if ui == "chips":
        if not isinstance(value, list):
            raise AnswerError("Expected a list of choices.")
        picked = [_s(v, 60) for v in value if _s(v, 60)][:12]
        picked = list(dict.fromkeys(picked))
        if not picked:
            raise AnswerError("Pick at least one.")
        if cfg.get("single"):
            picked = picked[:1]
        return picked

    if ui == "quick_list":
        if not isinstance(value, list):
            raise AnswerError("Expected a list of rows.")
        keys = [c["key"] for c in cfg.get("columns", [])]
        rows = []
        for row in value[:20]:
            if not isinstance(row, dict):
                continue
            clean = {k: _s(row.get(k), 120) for k in keys}
            if clean.get(keys[0]):
                rows.append(clean)
        if not rows:
            raise AnswerError("Add at least one row.")
        return rows

    if ui == "sliders":
        if not isinstance(value, dict):
            raise AnswerError("Expected slider values.")
        out = {}
        for s in cfg.get("sliders", []):
            try:
                v = int(round(float(value.get(s["id"], s.get("default", 50)))))
            except (TypeError, ValueError):
                v = s.get("default", 50)
            out[s["id"]] = max(0, min(100, v))
        return out

    if ui == "rank":
        items = cfg.get("items", [])
        if not isinstance(value, list) or sorted(value) != sorted(items):
            raise AnswerError("Ranking must include every item once.")
        return list(value)

    if ui == "hours":
        if not isinstance(value, dict):
            raise AnswerError("Expected opening hours.")
        out = {}
        for d in DAYS:
            day = value.get(d) or {}
            is_open = bool(day.get("open"))
            f, t = _s(day.get("from"), 5) or "09:00", _s(day.get("to"), 5) or "21:00"
            if is_open and (not _TIME.match(f) or not _TIME.match(t)):
                raise AnswerError(f"Check the time for {DAY_LABEL[d]}.")
            out[d] = {"open": is_open, "from": f, "to": t}
        return out

    if ui == "contact":
        if not isinstance(value, dict):
            raise AnswerError("Expected contact details.")
        out = {
            "phone": _s(value.get("phone"), 20),
            "whatsapp": bool(value.get("whatsapp", True)),
            "address": _s(value.get("address"), 200),
            "instagram": _s(value.get("instagram"), 60).lstrip("@"),
            "email": _s(value.get("email"), 120),
        }
        if out["phone"] and not re.fullmatch(r"[+\d][\d\s-]{6,18}", out["phone"]):
            raise AnswerError("That phone number doesn't look right.")
        if out["email"] and "@" not in out["email"]:
            raise AnswerError("That email doesn't look right.")
        if not (out["phone"] or out["address"] or out["instagram"] or out["email"]):
            raise AnswerError("Add at least one way to reach you.")
        return out

    raise AnswerError(f"Unknown input type {ui}")


# ---------------------------------------------------------------------------
# Facts: one-line summaries for the live DNA panel and the review card
# ---------------------------------------------------------------------------

def _hours_summary(h: dict) -> str:
    groups: list[tuple[list[str], str]] = []
    for d in DAYS:
        day = h.get(d, {})
        label = f"{day['from']}–{day['to']}" if day.get("open") else "Closed"
        if groups and groups[-1][1] == label:
            groups[-1][0].append(d)
        else:
            groups.append(([d], label))
    parts = []
    for days, label in groups:
        span = DAY_LABEL[days[0]] if len(days) == 1 else f"{DAY_LABEL[days[0]]}–{DAY_LABEL[days[-1]]}"
        parts.append(f"{span} {label}")
    return " · ".join(parts)


def _price(v: str) -> str:
    return f"₹{v}" if v and re.fullmatch(r"\d+(\.\d+)?", v) else v


def summarize(slot: dict, value: Any) -> str:
    ui, cfg = slot["ui"], slot.get("config", {})
    if ui == "text":
        return value if len(value) <= 110 else value[:107].rstrip() + "…"
    if ui == "this_or_that":
        opt = next((o for o in cfg.get("options", []) if o["id"] == value), None)
        return opt["label"] if opt else str(value)
    if ui == "chips":
        return ", ".join(value)
    if ui == "quick_list":
        cols = cfg.get("columns", [])
        price_key = next((c["key"] for c in cols if c.get("type") == "number"), None)
        bits = []
        for r in value[:3]:
            name = r.get(cols[0]["key"], "")
            p = _price(r.get(price_key, "")) if price_key else ""
            extra = r.get(cols[1]["key"], "") if not price_key and len(cols) > 1 else ""
            bits.append(" ".join(x for x in [name, p or (f"({extra})" if extra else "")] if x))
        more = f" +{len(value) - 3} more" if len(value) > 3 else ""
        return ", ".join(bits) + more
    if ui == "sliders":
        words = []
        for s in cfg.get("sliders", []):
            v = value.get(s["id"], 50)
            if v <= 35:
                words.append(s["left"])
            elif v >= 65:
                words.append(s["right"])
        return " · ".join(words) if words else "Balanced"
    if ui == "rank":
        return " → ".join(value[:3])
    if ui == "hours":
        return _hours_summary(value)
    if ui == "contact":
        bits = [value.get("phone")]
        if value.get("instagram"):
            bits.append("@" + value["instagram"])
        if value.get("address"):
            bits.append(value["address"][:40])
        return " · ".join(b for b in bits if b)
    return str(value)
