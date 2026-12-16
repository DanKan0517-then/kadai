"""The interviewer: classifies the business, phrases each question, and reads answers.

Pattern for every AI step: try Groq with a strict JSON contract, validate the
result, and fall back to a deterministic version if anything is off.
"""

from __future__ import annotations

import json
import re
from copy import deepcopy

from ..archetypes import ARCHETYPES
from .groq_client import SMART_MODEL, AIUnavailable, chat_json

# ---------------------------------------------------------------------------
# 1. Classify the opener
# ---------------------------------------------------------------------------

_NAME_PATTERNS = [
    r"(?:called|named|name is|known as)\s+[\"“']?([A-Z0-9][\w'&.\- ]{1,40}?)[\"”']?(?=[,.!]|\s+in\s|\s+and\s|\s+at\s|\s+near\s|$)",
    r"^(?i:we are|we're|this is|i run|i own|i have|my business is)\s+(?i:a\s+|an\s+)?[\"“']?([A-Z][\w'&.\-]*(?:\s+[A-Z][\w'&.\-]*){0,4})",
    r"^([A-Z][\w'&.\-]*(?:\s+[A-Z][\w'&.\-]*){0,4})\s+(?:is\s+(?:a|an|the)|sells|makes|offers|provides|does|has been)\s",
]
_LOCATION_PATTERN = r"\b(?:in|at|near)\s+([A-Z][\w\-]*(?:\s+[A-Z][\w\-]*){0,3})"


def _keyword_archetype(text: str) -> tuple[str, float]:
    t = f" {text.lower()} "
    best, best_score = "generic", 0
    for aid, a in ARCHETYPES.items():
        score = sum(2 if " " in k else 1 for k in a["keywords"] if re.search(rf"\b{re.escape(k)}\b", t))
        if score > best_score:
            best, best_score = aid, score
    confidence = 0.0 if best_score == 0 else min(0.55 + 0.15 * best_score, 0.9)
    return best, confidence


def _offline_name(text: str) -> str | None:
    clean = text.strip()
    for p in _NAME_PATTERNS:
        m = re.search(p, clean, flags=re.MULTILINE)
        if m:
            name = m.group(1).strip(" .,'\"")
            if 1 < len(name) <= 40 and name.lower() not in {"i", "we", "a", "an", "the"}:
                return name
    return None


def _offline_one_liner(text: str, name: str | None = None) -> str:
    first = re.split(r"(?<=[.!?])\s+", text.strip())[0].rstrip(" .")
    # "We're called X, a home bakery in Y" -> "A home bakery in Y"
    m = re.match(r"^(?:my|our)\s+([\w ]{2,30}?)\s+is\s+(?:called|named)\s+", first, flags=re.I)
    if name and m and name in first:
        tail = first.split(name, 1)[1].strip(" ,")
        return f"A {m.group(1).lower()} {tail}".strip()[:120]
    if name and name in first:
        rest = first.split(name, 1)[1].lstrip(" ,:-–")
        rest = re.sub(r"^(?:is|are|sells|makes|offers|provides)\s+", "", rest)
        if len(rest.split()) >= 3:
            first = rest[0].upper() + rest[1:]
    return first[:120]


def classify(opener: str) -> dict:
    kw_arch, kw_conf = _keyword_archetype(opener)
    loc = re.search(_LOCATION_PATTERN, opener)
    name = _offline_name(opener)
    fallback = {
        "archetype": kw_arch,
        "confidence": kw_conf,
        "name": name,
        "one_liner": _offline_one_liner(opener, name),
        "location": loc.group(1) if loc else None,
        "mentioned_items": [],
        "source": "offline",
    }
    system = (
        "You classify small businesses for a website builder used by shop owners in India. "
        "Reply with JSON only, matching this shape exactly: "
        '{"archetype": string, "confidence": number 0-1, "name": string|null, '
        '"one_liner": string, "location": string|null, "mentioned_items": string[]}. '
        f"archetype must be one of: {', '.join(ARCHETYPES)}. Use generic only if nothing fits. "
        "name: the business name only if the owner states it, else null. "
        "one_liner: a plain description in at most 12 words, no hype, no invented facts. "
        "mentioned_items: up to 5 products or services they actually mention, short names."
    )
    try:
        out = chat_json(system, opener, temperature=0.1, max_tokens=300)
    except AIUnavailable:
        return fallback

    arch = out.get("archetype") if out.get("archetype") in ARCHETYPES else kw_arch
    try:
        conf = float(out.get("confidence", 0.7))
    except (TypeError, ValueError):
        conf = 0.7
    items = [str(i).strip()[:40] for i in (out.get("mentioned_items") or []) if str(i).strip()][:5]
    name = out.get("name")
    name = str(name).strip()[:60] if name else fallback["name"]
    return {
        "archetype": arch,
        "confidence": max(0.0, min(conf, 1.0)),
        "name": name,
        "one_liner": str(out.get("one_liner") or fallback["one_liner"])[:120],
        "location": (str(out["location"])[:60] if out.get("location") else fallback["location"]),
        "mentioned_items": items,
        "source": "groq",
    }


# ---------------------------------------------------------------------------
# 2. Phrase the next question
# ---------------------------------------------------------------------------

_OFFLINE_LEAD_INS = {
    "vibe": "Nice choice. The preview on the right just switched to that look.",
    "audience": "Good, now I know who we're talking to.",
    "offerings": "That's the heart of your site sorted.",
    "differentiator": "That's a great hook. I'll make sure it's front and centre.",
    "personality": "Got it. That'll shape how your site sounds.",
    "priorities": "Layout order locked in.",
    "hours": "Hours saved. You can change them by chat any time.",
    "primary_action": "That'll be your main button.",
}


def _offline_spec(slot: dict, dna: dict, prev_key: str | None) -> dict:
    spec = deepcopy(slot)
    spec["lead_in"] = _OFFLINE_LEAD_INS.get(prev_key or "", "Thanks, noted." if prev_key else "")
    return spec


def personalize(slot: dict, archetype_id: str, dna: dict, prev: dict | None) -> tuple[dict, str]:
    """Return (question spec, source). Only wording and chip suggestions may change."""
    spec = _offline_spec(slot, dna, prev["key"] if prev else None)
    _apply_prefill(spec, dna)

    a = ARCHETYPES.get(archetype_id) or ARCHETYPES["generic"]
    identity = dna.get("identity", {})
    context = {
        "business": identity.get("name"),
        "what_they_do": identity.get("one_liner"),
        "location": identity.get("location"),
        "archetype": a["label"],
        "tone": a["tone"],
        "known_facts": dna.get("facts", {}),
        "previous_answer": prev,
        "next_question": {
            "goal": slot["question"],
            "input_type": slot["ui"],
            "options": slot["config"].get("options") if slot["ui"] == "chips" else None,
        },
    }
    system = (
        "You are the interviewer inside a website builder for small business owners in India. "
        "You ask one question at a time. Rewrite the next question so it sounds natural for this "
        "business, in the given tone. Plain everyday English, short sentences, no jargon, no emoji. "
        "Never invent facts about the business. Do not flatter. "
        "Reply with JSON only: "
        '{"lead_in": string, "question": string, "helper": string, "extra_options": string[]}. '
        "lead_in: one short sentence reacting to previous_answer specifically (empty string if "
        "previous_answer is null). question: at most 14 words, must ask for the same thing as goal. "
        "helper: at most 16 words of guidance. extra_options: only when input_type is chips, up to "
        "3 extra options that fit this specific business and are not already in options; else []."
    )
    try:
        out = chat_json(system, json.dumps(context, ensure_ascii=False), temperature=0.6, max_tokens=300)
    except AIUnavailable:
        return spec, "offline"

    q = str(out.get("question") or "").strip()
    if 8 <= len(q) <= 120:
        spec["question"] = q
    h = str(out.get("helper") or "").strip()
    if 0 < len(h) <= 140:
        spec["helper"] = h
    li = str(out.get("lead_in") or "").strip()
    spec["lead_in"] = li[:160] if prev and li else spec["lead_in"]
    if slot["ui"] == "chips" and not slot["config"].get("single"):
        existing = {o.lower() for o in spec["config"].get("options", [])}
        extras = []
        for o in out.get("extra_options") or []:
            o = str(o).strip()[:40]
            if o and o.lower() not in existing:
                extras.append(o)
                existing.add(o.lower())
        spec["config"]["options"] = spec["config"].get("options", []) + extras[:3]
    return spec, "groq"


def _apply_prefill(spec: dict, dna: dict) -> None:
    """Pre-fill the offerings table with items the owner already mentioned."""
    if spec["key"] == "offerings":
        items = dna.get("identity", {}).get("mentioned_items") or []
        if items:
            spec["config"]["prefill"] = [{"name": i} for i in items[:5]]


# ---------------------------------------------------------------------------
# 3. Read free-text answers
# ---------------------------------------------------------------------------

def _offline_points(text: str) -> list[str]:
    """Split the owner's own words into short, complete points. Never cut mid-phrase."""
    points: list[str] = []
    for sent in re.split(r"(?<=[.!?])\s+|\n+", text):
        sent = sent.strip(" .!")
        if not sent:
            continue
        if len(sent.split()) <= 14:
            points.append(sent)
            continue
        clauses = [c.strip(" ,.") for c in re.split(r",?\s+and\s+(?=(?:we|our|most|every|all|you|kids|there)\b)|;\s*", sent, flags=re.I)]
        good = [c for c in clauses if 3 <= len(c.split()) <= 14]
        if len(clauses) > 1 and good:
            points += [c[0].upper() + c[1:] for c in good]
        elif len(sent.split()) <= 18:
            points.append(sent)
    return points[:3]


def extract_insights(text: str, archetype_id: str) -> tuple[dict, str]:
    fallback = {"selling_points": _offline_points(text), "tagline": None}
    a = ARCHETYPES.get(archetype_id) or ARCHETYPES["generic"]
    system = (
        f"An owner of a {a['label']} business described what makes them different. "
        "Extract their real selling points. Never add claims they did not make. "
        'Reply with JSON only: {"selling_points": string[], "tagline": string}. '
        "selling_points: up to 3, each at most 8 words. "
        "tagline: at most 9 words, in their voice, based only on what they said."
    )
    try:
        out = chat_json(system, text, model=SMART_MODEL, temperature=0.5, max_tokens=250)
    except AIUnavailable:
        return fallback, "offline"
    points = [str(p).strip()[:80] for p in (out.get("selling_points") or []) if str(p).strip()][:3]
    tagline = str(out.get("tagline") or "").strip()[:80] or None
    return {"selling_points": points or fallback["selling_points"], "tagline": tagline}, "groq"
