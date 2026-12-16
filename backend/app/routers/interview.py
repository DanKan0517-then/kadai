from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import engine
from ..ai.groq_client import AIUnavailable, ai_mode, transcribe
from ..answers import AnswerError
from ..archetypes import all_archetypes_public
from ..db import get_db
from ..models import Business

router = APIRouter(prefix="/api")


class StartIn(BaseModel):
    opener: str = Field(min_length=8, max_length=1500)


class AnswerIn(BaseModel):
    turn_id: int
    value: Any = None
    skip: bool = False


class ArchetypeIn(BaseModel):
    archetype: str


class IdentityIn(BaseModel):
    name: str | None = Field(default=None, max_length=60)
    one_liner: str | None = Field(default=None, max_length=140)


def _biz(db: Session, business_id: str) -> Business:
    biz = db.get(Business, business_id)
    if not biz:
        raise HTTPException(404, "Business not found")
    return biz


@router.get("/meta")
def meta():
    return {"ai_mode": ai_mode(), "archetypes": all_archetypes_public()}


@router.post("/interview/start")
def start(body: StartIn, db: Session = Depends(get_db)):
    biz = engine.start(db, body.opener.strip())
    return engine.state(biz, engine.next_turn(db, biz))


@router.get("/interview/{business_id}")
def get_state(business_id: str, db: Session = Depends(get_db)):
    biz = _biz(db, business_id)
    return engine.state(biz, engine.next_turn(db, biz))


@router.post("/interview/{business_id}/answer")
def answer(business_id: str, body: AnswerIn, db: Session = Depends(get_db)):
    biz = _biz(db, business_id)
    try:
        engine.answer(db, biz, body.turn_id, body.value, body.skip)
    except AnswerError as e:
        raise HTTPException(422, str(e)) from e
    return engine.state(biz, engine.next_turn(db, biz))


@router.get("/interview/{business_id}/slot/{key}")
def revisit(business_id: str, key: str, db: Session = Depends(get_db)):
    """Open a specific question again, e.g. when editing from the review screen."""
    biz = _biz(db, business_id)
    try:
        turn = engine.turn_for_slot(db, biz, key)
    except AnswerError as e:
        raise HTTPException(404, str(e)) from e
    return engine.state(biz, turn)


@router.post("/interview/{business_id}/archetype")
def change_archetype(business_id: str, body: ArchetypeIn, db: Session = Depends(get_db)):
    biz = _biz(db, business_id)
    try:
        engine.change_archetype(db, biz, body.archetype)
    except AnswerError as e:
        raise HTTPException(422, str(e)) from e
    return engine.state(biz, engine.next_turn(db, biz))


@router.patch("/interview/{business_id}/identity")
def identity(business_id: str, body: IdentityIn, db: Session = Depends(get_db)):
    biz = _biz(db, business_id)
    engine.update_identity(db, biz, body.name, body.one_liner)
    return engine.state(biz, engine.next_turn(db, biz))


@router.get("/interview/{business_id}/history")
def history(business_id: str, db: Session = Depends(get_db)):
    """Full question-and-answer log for this business."""
    biz = _biz(db, business_id)
    return [
        {"slot": t.slot, "question": t.question.get("question"), "lead_in": t.question.get("lead_in"),
         "answer": t.answer, "skipped": t.skipped, "source": t.source,
         "asked_at": t.created_at, "answered_at": t.answered_at}
        for t in biz.turns
    ]


@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    data = await file.read()
    if len(data) > 15 * 1024 * 1024:
        raise HTTPException(413, "Recording too long")
    try:
        text = transcribe(file.filename or "audio.webm", data, file.content_type or "audio/webm")
    except AIUnavailable as e:
        raise HTTPException(503, "Voice input needs a Groq API key") from e
    return {"text": text}
