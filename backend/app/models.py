import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Business(Base):
    """One business going through onboarding (later: its site, updates, leads)."""

    __tablename__ = "businesses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(120), default="Your business")
    archetype: Mapped[str] = mapped_column(String(40), default="generic")
    archetype_confidence: Mapped[float] = mapped_column(default=0.0)
    # interviewing -> review -> (generating -> live, next phase)
    status: Mapped[str] = mapped_column(String(20), default="interviewing")
    opener: Mapped[str] = mapped_column(Text, default="")
    # Business DNA: identity, answers per slot, insights extracted by the AI
    dna: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)

    turns: Mapped[list["InterviewTurn"]] = relationship(
        back_populates="business", order_by="InterviewTurn.id", cascade="all, delete-orphan"
    )


class InterviewTurn(Base):
    """Every question asked and how it was answered. Doubles as the AI chat history."""

    __tablename__ = "interview_turns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True)
    slot: Mapped[str] = mapped_column(String(40))
    question: Mapped[dict] = mapped_column(JSON)  # the exact spec shown to the owner
    answer: Mapped[object | None] = mapped_column(JSON, nullable=True)
    skipped: Mapped[bool] = mapped_column(Boolean, default=False)
    source: Mapped[str] = mapped_column(String(12), default="offline")  # groq | offline
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    business: Mapped[Business] = relationship(back_populates="turns")


# ---------------------------------------------------------------------------
# Phase 2: generated site, versions, proposals, leads, chat logs, assets
# ---------------------------------------------------------------------------

from sqlalchemy import LargeBinary  # noqa: E402


class Site(Base):
    """The generated website. `draft` is what the owner edits; `published` is what visitors see."""

    __tablename__ = "sites"

    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), primary_key=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    draft: Mapped[dict] = mapped_column(JSON)
    published: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    draft_rev: Mapped[int] = mapped_column(Integer, default=1)
    published_rev: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class SiteVersion(Base):
    """Snapshot of the draft before each applied change. Undo restores the latest snapshot."""

    __tablename__ = "site_versions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True)
    doc: Mapped[dict] = mapped_column(JSON)
    note: Mapped[str] = mapped_column(String(200), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Proposal(Base):
    """A set of operations the AI proposed. Nothing changes until the owner applies it."""

    __tablename__ = "proposals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True)
    kind: Mapped[str] = mapped_column(String(20), default="update")  # update | design
    request: Mapped[str] = mapped_column(Text, default="")
    summary: Mapped[str] = mapped_column(Text, default="")
    ops: Mapped[list] = mapped_column(JSON)
    changes: Mapped[list] = mapped_column(JSON)
    status: Mapped[str] = mapped_column(String(12), default="pending")  # pending | applied | discarded
    source: Mapped[str] = mapped_column(String(12), default="offline")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Lead(Base):
    """Orders and enquiries from the published site (order form or chatbot)."""

    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True)
    kind: Mapped[str] = mapped_column(String(20), default="enquiry")  # order | custom_cake | enquiry
    name: Mapped[str] = mapped_column(String(80), default="")
    phone: Mapped[str] = mapped_column(String(24), default="")
    items: Mapped[list] = mapped_column(JSON, default=list)
    total: Mapped[int] = mapped_column(Integer, default=0)
    fulfilment: Mapped[str] = mapped_column(String(20), default="pickup")
    preferred_date: Mapped[str] = mapped_column(String(40), default="")
    message: Mapped[str] = mapped_column(Text, default="")
    source: Mapped[str] = mapped_column(String(20), default="form")  # form | chatbot
    status: Mapped[str] = mapped_column(String(12), default="new")  # new | contacted | done
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ChatLog(Base):
    """Every visitor question the site assistant saw, and whether it could answer from real data."""

    __tablename__ = "chat_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True)
    session_id: Mapped[str] = mapped_column(String(64), index=True)
    question: Mapped[str] = mapped_column(Text)
    reply: Mapped[str] = mapped_column(Text, default="")
    answered: Mapped[bool] = mapped_column(Boolean, default=True)
    resolved: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Asset(Base):
    """Photos the owner uploads (resized in the browser before upload)."""

    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True)
    mime: Mapped[str] = mapped_column(String(40))
    data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
