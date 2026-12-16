"""Design assistant for one clicked section: rewrite copy, change layout, restyle, swap photo."""

from __future__ import annotations

import json

from ..site import images as I
from ..site.ops import EDITABLE_CONTENT
from ..site.schema import SECTION_LABELS, VARIANTS
from .groq_client import SMART_MODEL, AIUnavailable, chat_json

QUICK = {
    "layout": "Try a different layout",
    "rewrite": "Rewrite the words, keep the facts",
    "shorter": "Make the words shorter and punchier",
    "warmer": "Make it warmer and more personal",
    "premium": "Make it feel more premium",
}


def cycle_variant(section: dict) -> str:
    opts = VARIANTS.get(section["type"], [section["variant"]])
    return opts[(opts.index(section["variant"]) + 1) % len(opts)] if section["variant"] in opts else opts[0]


def edit_section(doc: dict, section_id: str, instruction: str) -> dict:
    sec = next((s for s in doc["sections"] if s["id"] == section_id), None)
    if not sec:
        return {"reply": "", "ops": [], "clarify": "That section no longer exists.", "source": "offline"}
    stype = sec["type"]
    ins = instruction.strip()
    low = ins.lower()

    # Deterministic quick actions first
    if low in ("layout", QUICK["layout"].lower()) or "another layout" in low or "different layout" in low:
        v = cycle_variant(sec)
        return {"reply": f"Here's the {v} layout for {SECTION_LABELS.get(stype, stype)}.",
                "ops": [{"op": "section.variant", "section": section_id, "variant": v}], "summary": f"{SECTION_LABELS.get(stype)} layout: {v}",
                "source": "offline"}
    if low in ("hide", "hide section", "remove section"):
        return {"reply": "Hiding this section.", "ops": [{"op": "section.toggle", "section": section_id, "hidden": True}],
                "summary": f"Hide {SECTION_LABELS.get(stype)}", "source": "offline"}

    content = doc["content"].get(section_id, {})
    fields = {k: content.get(k, "") for k in EDITABLE_CONTENT.get(section_id, [])}
    has_image = section_id in ("hero", "story", "custom_cakes")
    biz = doc["data"]["business"]
    system = (
        "You are the design assistant in a website builder for small businesses. The owner clicked one section "
        "of their website and asked for a change. Propose the smallest set of edits that does what they asked. "
        "Use ONLY facts already on the site; never invent awards, years, ingredients, reviews or numbers. "
        "Plain warm English, no emoji. Keep text lengths similar unless asked to shorten. "
        f"Editable text fields: {list(fields)}. Allowed layouts for this section: {VARIANTS.get(stype)} (current: {sec['variant']}). "
        "Theme can change: hue 0-360, mode light/dark, radius sharp/soft/round, font_heading from "
        "[Fraunces, Playfair Display, Cormorant Garamond, Quicksand, Outfit, Space Grotesk, Inter, Manrope, Bebas Neue, Archivo]. "
        + ("If they want a different photo, set image_query to 2-4 words describing it. " if has_image else "")
        + 'Reply with JSON only: {"reply": "one short sentence", "fields": {only changed fields}, "variant": str|null, '
        '"theme": {only changed keys}|null, "image_query": str|null, "summary": "short title"}'
    )
    user = json.dumps({"business": biz.get("name"), "type": biz.get("archetype_label"), "section": SECTION_LABELS.get(stype, stype),
                       "current_text": fields, "theme": doc["theme"], "request": ins,
                       "facts": {"menu": [i["name"] for i in doc["data"]["menu"][:8]], "location": biz.get("location")}}, ensure_ascii=False)
    try:
        out = chat_json(system, user, model=SMART_MODEL, temperature=0.7, max_tokens=800)
    except AIUnavailable:
        if "photo" in low or "image" in low or "picture" in low:
            return {"reply": "Pick a new photo from the suggestions below, or upload your own.", "ops": [], "open_images": True, "source": "offline"}
        return {"reply": "", "ops": [], "source": "offline",
                "clarify": "Rewriting needs the AI key on the server. You can still edit the text directly below, change the layout, or swap the photo."}

    ops: list[dict] = []
    f = {k: v for k, v in (out.get("fields") or {}).items() if k in fields and isinstance(v, str) and v.strip()}
    if f:
        ops.append({"op": "content.update", "section": section_id, "fields": f})
    if out.get("variant") in VARIANTS.get(stype, []) and out["variant"] != sec["variant"]:
        ops.append({"op": "section.variant", "section": section_id, "variant": out["variant"]})
    if isinstance(out.get("theme"), dict) and out["theme"]:
        ops.append({"op": "theme.update", "fields": out["theme"]})
    if has_image and out.get("image_query"):
        used = {content.get("image", {}).get("id")}
        ops.append({"op": "image.set", "target": section_id, "image": I.pick(str(out["image_query"]), used)})
    return {"reply": str(out.get("reply") or "Here's a version.")[:300], "ops": ops,
            "summary": str(out.get("summary") or f"Edit {SECTION_LABELS.get(stype)}")[:100], "source": "groq",
            "clarify": None if ops else "I couldn't work out a change for that. Could you say it differently?"}
