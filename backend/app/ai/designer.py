"""Art director: picks layouts and section order from the Business DNA. Never writes copy."""

from __future__ import annotations

import json

from ..site.schema import VARIANTS
from .groq_client import SMART_MODEL, AIUnavailable, chat_json

ORDERABLE = ["menu", "custom_cakes", "story", "gallery", "visit", "faq"]


def art_direct(brief: dict, fallback: dict) -> tuple[dict, str]:
    """Return ({variants: {section: variant}, order: [...], rationale}, source)."""
    system = (
        "You are the art director for a small business website builder. Given the business brief, "
        "choose a layout variant for each section and the order of the middle sections. "
        "Reply with JSON only: "
        '{"variants": {"hero": str, "highlights": str, "menu": str, "custom_cakes": str, "story": str, '
        '"gallery": str, "visit": str, "cta_band": str}, "order": [str], "rationale": str}. '
        f"Allowed variants: {json.dumps({k: v for k, v in VARIANTS.items() if k not in ('faq', 'offers')})}. "
        "Variant meanings: hero.split = text beside a photo; hero.fullbleed = full-width photo with text over it, "
        "dramatic; hero.editorial = huge type with a photo collage, premium magazine feel. "
        "menu.cards = photo cards; menu.board = elegant menu-board list with dotted price leaders, premium; "
        "menu.showcase = one big featured item plus cards. story.split = photo beside text; story.centered = quote-like. "
        f"order must be a permutation of {ORDERABLE}; put what the owner ranked first earlier. "
        "rationale: one sentence on why this fits the brand."
    )
    try:
        out = chat_json(system, json.dumps(brief, ensure_ascii=False), model=SMART_MODEL, temperature=0.5, max_tokens=400)
    except AIUnavailable:
        return fallback, "offline"
    variants = dict(fallback["variants"])
    for k, v in (out.get("variants") or {}).items():
        if k in VARIANTS and v in VARIANTS[k]:
            variants[k] = v
    order = [s for s in out.get("order") or [] if s in ORDERABLE]
    order = list(dict.fromkeys(order)) + [s for s in fallback["order"] if s not in order]
    rationale = str(out.get("rationale") or fallback.get("rationale", ""))[:220]
    return {"variants": variants, "order": order, "rationale": rationale}, "groq"
