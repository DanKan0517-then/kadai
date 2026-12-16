"""Copywriter: writes each section's words separately (small prompts, run in parallel)."""

from __future__ import annotations

import json

from .groq_client import SMART_MODEL, AIUnavailable, FAST_MODEL, chat_json, parallel

RULES = (
    "Rules: write in the owner's brand voice. Plain, warm, specific English for customers in India. "
    "Use ONLY facts in the brief. Never invent awards, years in business, ingredients, certifications, "
    "customer counts, reviews or claims the owner didn't make. No emoji. No exclamation marks overload. "
    "Short sentences. Reply with JSON only."
)

# section -> (field limits in characters)
SPECS: dict[str, dict[str, int]] = {
    "hero": {"eyebrow": 40, "headline": 60, "subheadline": 160, "cta_secondary": 28},
    "story": {"eyebrow": 30, "title": 60, "body": 520},
    "menu": {"eyebrow": 30, "title": 40, "intro": 140},
    "custom_cakes": {"eyebrow": 30, "title": 60, "body": 260},
    "gallery": {"title": 50, "subtitle": 120},
    "visit": {"title": 40, "note": 140},
    "cta_band": {"title": 60, "body": 140},
    "faq": {"title": 40},
}

GUIDES = {
    "hero": "headline: a memorable line of at most 8 words. subheadline: one sentence saying what they make and for whom.",
    "story": "body: 2 short paragraphs (separate with \\n\\n) telling why the business is different, built from the owner's own words.",
    "menu": "intro: one sentence inviting people to the menu. Mention prices are in rupees only if useful.",
    "custom_cakes": "body: 2 sentences about custom cake orders, including the notice period if given.",
    "gallery": "subtitle: one line inviting people to look.",
    "visit": "note: one line on finding or reaching the shop.",
    "cta_band": "A closing nudge to order using the main action.",
    "faq": "title: a friendly heading for a FAQ.",
}


def _write_one(section: str, brief: dict) -> dict:
    spec = SPECS[section]
    system = (
        f"You write the {section} section of a small business website. {RULES} "
        f"Shape: {json.dumps({k: f'string, max {v} chars' for k, v in spec.items()})}. {GUIDES.get(section, '')}"
    )
    out = chat_json(system, json.dumps(brief, ensure_ascii=False), model=SMART_MODEL, temperature=0.75, max_tokens=500)
    clean = {}
    for k, limit in spec.items():
        v = str(out.get(k) or "").strip()
        if v:
            clean[k] = v[:limit]
    return clean


def write_sections(brief: dict, fallback: dict[str, dict]) -> tuple[dict[str, dict], str]:
    """Write all sections in parallel. Any section that fails keeps its fallback copy."""
    results = parallel({s: (lambda s=s: _write_one(s, brief)) for s in SPECS})
    content = {k: dict(v) for k, v in fallback.items()}
    any_ai = False
    for s, r in results.items():
        if isinstance(r, Exception) or not r:
            continue
        any_ai = True
        content.setdefault(s, {}).update(r)
    return content, "groq" if any_ai else "offline"


def describe_menu(items: list[dict], brief: dict, categories: list[str]) -> tuple[dict[str, dict], str]:
    """Short descriptions + categories for menu items, keyed by item id."""
    system = (
        "You write menu descriptions for a bakery or food business website. "
        f"{RULES} For each item give a mouth-watering description of at most 14 words based only on its "
        "name and the owner's note. Do not claim ingredients, eggless, sugar-free or anything not in the name or note. "
        f"category must be one of {categories}. "
        'Shape: {"items": [{"id": str, "description": str, "category": str}]}'
    )
    payload = {"brand_voice": brief.get("voice"), "items": [{"id": i["id"], "name": i["name"], "note": i.get("note", "")} for i in items]}
    try:
        out = chat_json(system, json.dumps(payload, ensure_ascii=False), model=FAST_MODEL, temperature=0.7, max_tokens=900)
    except AIUnavailable:
        return {}, "offline"
    res = {}
    for it in out.get("items") or []:
        if not isinstance(it, dict) or not it.get("id"):
            continue
        d = {"description": str(it.get("description") or "").strip()[:110]}
        if it.get("category") in categories:
            d["category"] = it["category"]
        res[str(it["id"])] = d
    return res, "groq" if res else "offline"
