"""Interview state machine: which slot is next, saving answers, building the client state."""

from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from . import answers as A
from .ai import interviewer
from .ai.groq_client import ai_mode
from .archetypes import ARCHETYPES, archetype_public, build_slots, get_slot
from .models import Business, InterviewTurn

# Slots whose answers still make sense after the owner changes their business type.
_PORTABLE_SLOTS = {"offerings", "differentiator", "personality", "hours", "contact"}


def _empty_dna() -> dict:
    return {"identity": {}, "answers": {}, "skipped": [], "facts": {}, "insights": {}, "style": None}


def _save_dna(biz: Business, dna: dict) -> None:
    biz.dna = deepcopy(dna)  # reassign so SQLAlchemy notices the JSON change


# ---------------------------------------------------------------------------
# Start
# ---------------------------------------------------------------------------

def start(db: Session, opener: str) -> Business:
    info = interviewer.classify(opener)
    dna = _empty_dna()
    dna["identity"] = {
        "name": info["name"] or "Your business",
        "one_liner": info["one_liner"],
        "location": info["location"],
        "mentioned_items": info["mentioned_items"],
    }
    biz = Business(
        name=dna["identity"]["name"],
        archetype=info["archetype"],
        archetype_confidence=info["confidence"],
        opener=opener,
        dna=dna,
    )
    db.add(biz)
    db.flush()
    db.add(InterviewTurn(
        business_id=biz.id, slot="opener",
        question={"key": "opener", "question": "Tell me about your business", "ui": "text"},
        answer=opener, source=info["source"], answered_at=datetime.now(timezone.utc),
    ))
    db.commit()
    return biz


# ---------------------------------------------------------------------------
# Next question
# ---------------------------------------------------------------------------

def _remaining(biz: Business) -> list[dict]:
    done = set(biz.dna.get("answers", {})) | set(biz.dna.get("skipped", []))
    return [s for s in build_slots(biz.archetype) if s["key"] not in done]


def _last_answered(db: Session, biz: Business) -> dict | None:
    t = (db.query(InterviewTurn)
         .filter(InterviewTurn.business_id == biz.id, InterviewTurn.answered_at.isnot(None),
                 InterviewTurn.slot != "opener")
         .order_by(InterviewTurn.answered_at.desc(), InterviewTurn.id.desc()).first())
    if not t:
        return None
    return {"key": t.slot, "title": t.question.get("title"),
            "answer": "skipped" if t.skipped else biz.dna.get("facts", {}).get(t.slot)}


def _turn_for(db: Session, biz: Business, slot: dict) -> InterviewTurn:
    """Reuse an open turn for this slot (so refresh/resume doesn't re-ask the AI)."""
    open_turn = (db.query(InterviewTurn)
                 .filter(InterviewTurn.business_id == biz.id, InterviewTurn.slot == slot["key"],
                         InterviewTurn.answered_at.is_(None))
                 .order_by(InterviewTurn.id.desc()).first())
    if open_turn:
        return open_turn
    spec, source = interviewer.personalize(slot, biz.archetype, biz.dna, _last_answered(db, biz))
    turn = InterviewTurn(business_id=biz.id, slot=slot["key"], question=spec, source=source)
    db.add(turn)
    db.commit()
    return turn


def next_turn(db: Session, biz: Business) -> InterviewTurn | None:
    remaining = _remaining(biz)
    if not remaining:
        if biz.status == "interviewing":
            biz.status = "review"
            db.commit()
        return None
    return _turn_for(db, biz, remaining[0])


def turn_for_slot(db: Session, biz: Business, key: str) -> InterviewTurn:
    slot = get_slot(biz.archetype, key)
    if not slot:
        raise A.AnswerError("Unknown question.")
    return _turn_for(db, biz, slot)


# ---------------------------------------------------------------------------
# Answer
# ---------------------------------------------------------------------------

def answer(db: Session, biz: Business, turn_id: int, value, skip: bool) -> None:
    turn = db.get(InterviewTurn, turn_id)
    if not turn or turn.business_id != biz.id:
        raise A.AnswerError("That question doesn't belong to this business.")
    slot = get_slot(biz.archetype, turn.slot)
    if not slot:
        raise A.AnswerError("That question no longer applies.")
    # Validate against the spec actually shown (AI may have added chip options).
    shown = {**slot, "config": turn.question.get("config", slot["config"])}

    dna = deepcopy(biz.dna)
    key = slot["key"]
    if skip:
        dna["answers"].pop(key, None)
        dna["facts"].pop(key, None)
        if key not in dna["skipped"]:
            dna["skipped"].append(key)
        turn.answer, turn.skipped = None, True
    else:
        clean = A.validate(shown, value)
        dna["answers"][key] = clean
        dna["facts"][key] = A.summarize(shown, clean)
        dna["skipped"] = [k for k in dna["skipped"] if k != key]
        turn.answer, turn.skipped = clean, False
        _side_effects(dna, biz, shown, clean)

    turn.answered_at = datetime.now(timezone.utc)
    # Close any other open turns for this slot (e.g. after editing from review).
    for t in biz.turns:
        if t.slot == key and t.answered_at is None and t.id != turn.id:
            db.delete(t)
    _save_dna(biz, dna)
    db.commit()


def _side_effects(dna: dict, biz: Business, slot: dict, value) -> None:
    if slot["key"] == "vibe":
        opt = next((o for o in slot["config"]["options"] if o["id"] == value), None)
        dna["style"] = deepcopy(opt["style"]) if opt else None
    if slot["key"] == "differentiator":
        insights, _ = interviewer.extract_insights(value, biz.archetype)
        dna["insights"] = insights


# ---------------------------------------------------------------------------
# Change archetype
# ---------------------------------------------------------------------------

def change_archetype(db: Session, biz: Business, archetype_id: str) -> None:
    if archetype_id not in ARCHETYPES:
        raise A.AnswerError("Unknown business type.")
    if archetype_id == biz.archetype:
        return
    dna = deepcopy(biz.dna)
    for bucket in ("answers", "facts"):
        dna[bucket] = {k: v for k, v in dna[bucket].items() if k in _PORTABLE_SLOTS}
    dna["skipped"] = [k for k in dna["skipped"] if k in _PORTABLE_SLOTS]
    dna["style"] = None
    biz.archetype, biz.archetype_confidence, biz.status = archetype_id, 1.0, "interviewing"
    for t in list(biz.turns):
        if t.answered_at is None:
            db.delete(t)
    _save_dna(biz, dna)
    db.commit()


def update_identity(db: Session, biz: Business, name: str | None, one_liner: str | None) -> None:
    dna = deepcopy(biz.dna)
    if name is not None and name.strip():
        dna["identity"]["name"] = name.strip()[:60]
        biz.name = dna["identity"]["name"]
    if one_liner is not None:
        dna["identity"]["one_liner"] = one_liner.strip()[:140]
    _save_dna(biz, dna)
    db.commit()


# ---------------------------------------------------------------------------
# Client state
# ---------------------------------------------------------------------------

def state(biz: Business, turn: InterviewTurn | None) -> dict:
    slots = build_slots(biz.archetype)
    dna = biz.dna
    answered, skipped = set(dna.get("answers", {})), set(dna.get("skipped", []))
    current = turn.slot if turn else None
    progress = []
    for s in slots:
        if s["key"] == current:
            status = "current"
        elif s["key"] in answered:
            status = "answered"
        elif s["key"] in skipped:
            status = "skipped"
        else:
            status = "upcoming"
        progress.append({"key": s["key"], "title": s["title"], "status": status})

    question = None
    if turn:
        question = {**turn.question, "turn_id": turn.id, "source": turn.source,
                    "previous_answer": dna.get("answers", {}).get(turn.slot)}

    facts = [{"key": s["key"], "title": s["title"], "ui": s["ui"], "summary": dna["facts"][s["key"]]}
             for s in slots if s["key"] in dna.get("facts", {})]

    return {
        "business_id": biz.id,
        "status": biz.status,
        "ai_mode": ai_mode(),
        "archetype": {**archetype_public(biz.archetype), "confidence": round(biz.archetype_confidence, 2)},
        "identity": dna.get("identity", {}),
        "answers": dna.get("answers", {}),
        "facts": facts,
        "insights": dna.get("insights", {}),
        "style": dna.get("style"),
        "offerings_columns": next((s["config"]["columns"] for s in slots if s["key"] == "offerings"), []),
        "progress": progress,
        "answered_count": len([p for p in progress if p["status"] in ("answered", "skipped")]),
        "total": len(slots),
        "question": question,
        "has_site": biz.status in ("site", "live"),
    }
