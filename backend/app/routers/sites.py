"""Owner-side API: generate, edit (preview -> apply -> undo), publish, assistant tools, inbox."""

import os
import re
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..ai import business as B
from ..ai import section_editor, updates
from ..db import get_db
from ..models import Asset, Business, ChatLog, Lead, Proposal
from ..site import images as I
from ..site import service as S
from ..site.ops import OpError

router = APIRouter(prefix="/api/sites")

PUBLIC_URL = os.getenv("PUBLIC_SITE_URL", "http://localhost:5173").rstrip("/")


class MessageIn(BaseModel):
    message: str = Field(min_length=1, max_length=1500)


class DirectIn(BaseModel):
    ops: list[dict[str, Any]]
    note: str = "Edit"


class GoalIn(BaseModel):
    goal: str = Field(default="Bring in more orders this week", max_length=200)


class SubjectIn(BaseModel):
    subject: str = Field(min_length=2, max_length=300)


class StatusIn(BaseModel):
    status: str


def _biz(db: Session, bid: str) -> Business:
    biz = db.get(Business, bid)
    if not biz:
        raise HTTPException(404, "Business not found")
    return biz


def _site(db: Session, bid: str):
    site = S.get(db, bid)
    if not site:
        raise HTTPException(404, "No website yet")
    return site


def site_url(slug: str) -> str:
    return f"{PUBLIC_URL}/s/{slug}"


def _state(db, site, biz):
    return S.state(site, biz, db) | {"url": site_url(site.slug)}


@router.post("/{bid}/generate")
def generate(bid: str, db: Session = Depends(get_db)):
    biz = _biz(db, bid)
    if biz.status == "interviewing":
        raise HTTPException(409, "Finish the interview first")
    site, report = S.create(db, biz)
    return _state(db, site, biz) | {"report": report}


@router.get("/{bid}")
def get_site(bid: str, db: Session = Depends(get_db)):
    biz = _biz(db, bid)
    return _state(db, _site(db, bid), biz)


def _proposal_response(db, site, result: dict, request: str, kind: str) -> dict:
    """Turn an AI result into a stored proposal (with preview), or a clarifying reply."""
    if result.get("clarify") or not result.get("ops"):
        return {"reply": result.get("reply") or "", "clarify": result.get("clarify"), "proposal": None,
                "open_images": result.get("open_images", False), "source": result.get("source")}
    try:
        p = S.propose(db, site, result["ops"], request=request, summary=result.get("summary") or request,
                      kind=kind, source=result.get("source", "offline"))
    except OpError as e:
        return {"reply": "", "clarify": str(e), "proposal": None, "source": result.get("source")}
    return {"reply": result.get("reply") or "", "clarify": None, "proposal": S.proposal_out(p), "source": result.get("source")}


@router.post("/{bid}/assistant")
def assistant(bid: str, body: MessageIn, db: Session = Depends(get_db)):
    site = _site(db, bid)
    result = updates.interpret(body.message, site.draft)
    return _proposal_response(db, site, result, body.message, "update")


@router.post("/{bid}/sections/{section_id}/edit")
def edit_section(bid: str, section_id: str, body: MessageIn, db: Session = Depends(get_db)):
    site = _site(db, bid)
    result = section_editor.edit_section(site.draft, section_id, body.message)
    return _proposal_response(db, site, result, body.message, "design")


@router.post("/{bid}/proposals/{pid}/apply")
def apply(bid: str, pid: int, db: Session = Depends(get_db)):
    biz, site = _biz(db, bid), _site(db, bid)
    p = db.get(Proposal, pid)
    if not p or p.business_id != bid:
        raise HTTPException(404, "Change not found")
    try:
        res = S.apply_proposal(db, site, p)
    except OpError as e:
        raise HTTPException(422, str(e)) from e
    return _state(db, site, biz) | res


@router.post("/{bid}/proposals/{pid}/discard")
def discard(bid: str, pid: int, db: Session = Depends(get_db)):
    p = db.get(Proposal, pid)
    if p and p.business_id == bid and p.status == "pending":
        p.status = "discarded"
        db.commit()
    return {"ok": True}


@router.post("/{bid}/direct")
def direct(bid: str, body: DirectIn, db: Session = Depends(get_db)):
    biz, site = _biz(db, bid), _site(db, bid)
    try:
        res = S.apply_direct(db, site, body.ops, body.note)
    except OpError as e:
        raise HTTPException(422, str(e)) from e
    return _state(db, site, biz) | res


@router.post("/{bid}/undo")
def undo(bid: str, db: Session = Depends(get_db)):
    biz, site = _biz(db, bid), _site(db, bid)
    v = S.undo(db, site)
    if not v:
        raise HTTPException(409, "Nothing to undo")
    return _state(db, site, biz) | {"undone": v.note}


@router.post("/{bid}/publish")
def publish(bid: str, db: Session = Depends(get_db)):
    biz, site = _biz(db, bid), _site(db, bid)
    S.publish(db, site, biz)
    return _state(db, site, biz)


# ---------------------------------------------------------------------------
# Business assistant
# ---------------------------------------------------------------------------

def _unanswered(db, bid) -> list[str]:
    rows = (db.query(ChatLog).filter(ChatLog.business_id == bid, ChatLog.answered.is_(False), ChatLog.resolved.is_(False))
            .order_by(ChatLog.id.desc()).limit(10).all())
    return [r.question for r in rows]


@router.get("/{bid}/insights")
def insights(bid: str, ai: bool = False, db: Session = Depends(get_db)):
    site = _site(db, bid)
    out = B.health(site.draft, _unanswered(db, bid))
    out["suggestions"], out["source"] = B.review(site.draft) if ai else ([], "offline")
    out["leads_new"] = db.query(Lead).filter(Lead.business_id == bid, Lead.status == "new").count()
    return out


@router.post("/{bid}/offers/ideas")
def offer_ideas(bid: str, body: GoalIn, db: Session = Depends(get_db)):
    site = _site(db, bid)
    ideas, source = B.offer_ideas(site.draft, body.goal)
    return {"ideas": ideas, "source": source}


@router.post("/{bid}/marketing")
def marketing(bid: str, body: SubjectIn, db: Session = Depends(get_db)):
    site = _site(db, bid)
    url = site_url(site.slug)
    copy, source = B.promo_copy(site.draft, body.subject, url)
    from urllib.parse import quote
    return copy | {"source": source, "whatsapp_share": f"https://wa.me/?text={quote(copy['whatsapp'])}", "url": url}


@router.get("/{bid}/images")
def image_suggestions(bid: str, q: str = "", db: Session = Depends(get_db)):
    _site(db, bid)
    uploads = db.query(Asset.id).filter(Asset.business_id == bid).order_by(Asset.created_at.desc()).limit(12).all()
    return {"library": I.suggestions(q, 12), "uploads": [{"src": f"/api/assets/{a.id}", "alt": "Your photo", "source": "upload", "id": a.id} for a in uploads]}


@router.post("/{bid}/assets")
async def upload_asset(bid: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    _biz(db, bid)
    if file.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(415, "Upload a JPG, PNG or WebP photo")
    data = await file.read()
    if len(data) > 3 * 1024 * 1024:
        raise HTTPException(413, "Photo too large (max 3 MB after resizing)")
    a = Asset(business_id=bid, mime=file.content_type, data=data)
    db.add(a)
    db.commit()
    return {"src": f"/api/assets/{a.id}", "alt": "Your photo", "source": "upload", "id": a.id}


# ---------------------------------------------------------------------------
# Inbox: orders, enquiries, questions the assistant couldn't answer
# ---------------------------------------------------------------------------

@router.get("/{bid}/leads")
def leads(bid: str, db: Session = Depends(get_db)):
    rows = db.query(Lead).filter(Lead.business_id == bid).order_by(Lead.id.desc()).limit(100).all()
    qs = (db.query(ChatLog).filter(ChatLog.business_id == bid, ChatLog.answered.is_(False), ChatLog.resolved.is_(False))
          .order_by(ChatLog.id.desc()).limit(30).all())
    return {
        "leads": [{"id": r.id, "kind": r.kind, "name": r.name, "phone": r.phone, "items": r.items, "total": r.total,
                   "fulfilment": r.fulfilment, "preferred_date": r.preferred_date, "message": r.message, "source": r.source,
                   "status": r.status, "created_at": r.created_at,
                   "whatsapp": f"https://wa.me/{_wa_digits(r.phone)}" if _wa_digits(r.phone) else None} for r in rows],
        "questions": [{"id": q.id, "question": q.question, "created_at": q.created_at} for q in qs],
    }


@router.patch("/{bid}/leads/{lid}")
def lead_status(bid: str, lid: int, body: StatusIn, db: Session = Depends(get_db)):
    r = db.get(Lead, lid)
    if not r or r.business_id != bid or body.status not in ("new", "contacted", "done"):
        raise HTTPException(404, "Not found")
    r.status = body.status
    db.commit()
    return {"ok": True}


@router.post("/{bid}/questions/{qid}/resolve")
def resolve_question(bid: str, qid: int, db: Session = Depends(get_db)):
    q = db.get(ChatLog, qid)
    if q and q.business_id == bid:
        q.resolved = True
        db.commit()
    return {"ok": True}


def _wa_digits(phone: str) -> str:
    d = re.sub(r"\D", "", phone or "")
    if len(d) == 10:
        d = "91" + d
    return d if len(d) >= 11 else ""


class ProposeIn(BaseModel):
    ops: list[dict[str, Any]]
    summary: str = Field(default="Change", max_length=200)
    kind: str = "update"


@router.post("/{bid}/propose")
def propose(bid: str, body: ProposeIn, db: Session = Depends(get_db)):
    """Preview a specific set of ops (e.g. 'Add this offer' from the marketing panel)."""
    site = _site(db, bid)
    result = {"ops": body.ops, "summary": body.summary, "reply": "", "source": "offline"}
    return _proposal_response(db, site, result, body.summary, body.kind if body.kind in ("update", "design") else "update")
