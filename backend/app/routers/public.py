"""Visitor-side API: the published site, the site assistant, orders and enquiries."""

import re
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..ai import chatbot
from ..db import get_db
from ..models import Asset, ChatLog, Lead, Site
from .sites import _wa_digits

router = APIRouter(prefix="/api")


class ChatMsg(BaseModel):
    role: str
    content: str = Field(max_length=800)


class ChatIn(BaseModel):
    session_id: str = Field(min_length=4, max_length=64)
    messages: list[ChatMsg] = Field(min_length=1, max_length=30)


class LeadItem(BaseModel):
    name: str = Field(max_length=80)
    qty: int = Field(default=1, ge=1, le=99)
    price: float | None = None


class LeadIn(BaseModel):
    kind: str = "order"
    name: str = Field(min_length=1, max_length=80)
    phone: str = Field(min_length=7, max_length=20)
    items: list[LeadItem] = []
    fulfilment: str = "pickup"
    preferred_date: str = Field(default="", max_length=40)
    message: str = Field(default="", max_length=800)
    source: str = "form"


def _published(db: Session, slug: str) -> Site:
    site = db.query(Site).filter(Site.slug == slug).first()
    if not site or not site.published:
        raise HTTPException(404, "This site isn't published yet")
    return site


@router.get("/public/{slug}")
def public_site(slug: str, db: Session = Depends(get_db)):
    site = _published(db, slug)
    return {"slug": slug, "doc": site.published, "published_at": site.published_at}


def _order_text(doc: dict, lead: Lead) -> str:
    lines = [f"Hi {doc['data']['business'].get('name')}! New {'cake enquiry' if lead.kind == 'custom_cake' else lead.kind} from your website:"]
    for it in lead.items or []:
        lines.append(f"• {it.get('qty', 1)} × {it.get('name')}")
    if lead.total:
        lines.append(f"Total: ₹{lead.total}")
    lines.append(f"Name: {lead.name} · {lead.phone}")
    if lead.fulfilment:
        lines.append(f"{lead.fulfilment.capitalize()}{' on ' + lead.preferred_date if lead.preferred_date else ''}")
    if lead.message:
        lines.append(f"Note: {lead.message}")
    return "\n".join(lines)


def _create_lead(db: Session, site: Site, data: dict) -> tuple[Lead, str | None]:
    doc = site.published
    menu = {i["name"].lower(): i for i in doc["data"]["menu"]}
    items, total = [], 0
    for it in data.get("items") or []:
        name = str(it.get("name", ""))[:80]
        qty = max(1, min(99, int(it.get("qty") or 1)))
        m = menu.get(name.lower())
        price = m.get("price") if m else None  # never trust client prices
        items.append({"name": m["name"] if m else name, "qty": qty, "price": price})
        total += int((price or 0) * qty)
    lead = Lead(business_id=site.business_id, kind=data.get("kind") if data.get("kind") in ("order", "custom_cake", "enquiry") else "enquiry",
                name=str(data.get("name", ""))[:80], phone=re.sub(r"[^\d+ ]", "", str(data.get("phone", "")))[:20],
                items=items, total=total, fulfilment="delivery" if data.get("fulfilment") == "delivery" else "pickup",
                preferred_date=str(data.get("preferred_date") or data.get("date") or "")[:40],
                message=str(data.get("message") or "")[:800], source=data.get("source", "form"))
    db.add(lead)
    db.commit()
    owner = _wa_digits(doc["data"]["contact"].get("phone", "")) if doc["data"]["contact"].get("whatsapp", True) else ""
    wa = f"https://wa.me/{owner}?text={quote(_order_text(doc, lead))}" if owner else None
    return lead, wa


@router.post("/public/{slug}/leads")
def create_lead(slug: str, body: LeadIn, db: Session = Depends(get_db)):
    site = _published(db, slug)
    if len(re.sub(r"\D", "", body.phone)) < 7:
        raise HTTPException(422, "Please enter a valid phone number")
    lead, wa = _create_lead(db, site, body.model_dump())
    return {"ok": True, "lead_id": lead.id, "total": lead.total, "whatsapp_url": wa}


@router.post("/public/{slug}/chat")
def chat(slug: str, body: ChatIn, db: Session = Depends(get_db)):
    site = _published(db, slug)
    history = [m.model_dump() for m in body.messages]
    r = chatbot.reply(site.published, history)
    question = history[-1]["content"] if history[-1]["role"] == "user" else ""
    if question:
        db.add(ChatLog(business_id=site.business_id, session_id=body.session_id, question=question[:800],
                       reply=r["reply"][:800], answered=not r["unanswered"]))
        db.commit()
    out = {"reply": r["reply"], "actions": r.get("actions", []), "lead_created": False, "whatsapp_url": None, "source": r["source"]}
    lead = r.get("lead") or {}
    if r.get("ready") and len(re.sub(r"\D", "", str(lead.get("phone", "")))) >= 7 and lead.get("name"):
        kind = {"custom_cake": "custom_cake", "order": "order"}.get(r.get("intent"), "enquiry")
        created, wa = _create_lead(db, site, lead | {"kind": kind, "source": "chatbot"})
        out.update(lead_created=True, whatsapp_url=wa)
        out["actions"] = [{"type": "whatsapp", "label": "Send on WhatsApp too", "url": wa}] if wa else []
    return out


@router.get("/assets/{aid}")
def asset(aid: str, db: Session = Depends(get_db)):
    a = db.get(Asset, aid)
    if not a:
        raise HTTPException(404, "Not found")
    return Response(content=a.data, media_type=a.mime, headers={"Cache-Control": "public, max-age=31536000, immutable"})
