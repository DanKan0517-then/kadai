"""Site lifecycle: generate, propose -> preview -> apply, undo, publish."""

from __future__ import annotations

import re
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from ..models import Business, Proposal, Site, SiteVersion
from . import ops as O
from .generator import generate

MAX_VERSIONS = 40


def slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower().replace("&", "and")).strip("-")
    return s[:50] or "my-business"


def unique_slug(db: Session, name: str, business_id: str) -> str:
    base, n = slugify(name), 1
    slug = base
    while True:
        other = db.query(Site).filter(Site.slug == slug).first()
        if not other or other.business_id == business_id:
            return slug
        n += 1
        slug = f"{base}-{n}"


def get(db: Session, business_id: str) -> Site | None:
    return db.get(Site, business_id)


def _snapshot(db: Session, site: Site, note: str) -> None:
    db.add(SiteVersion(business_id=site.business_id, doc=site.draft, note=note[:200]))
    old = (db.query(SiteVersion).filter(SiteVersion.business_id == site.business_id)
           .order_by(SiteVersion.id.desc()).offset(MAX_VERSIONS).all())
    for v in old:
        db.delete(v)


def create(db: Session, biz: Business) -> tuple[Site, dict]:
    doc, report = generate(biz)
    site = get(db, biz.id)
    if site:
        _snapshot(db, site, "Before regenerating")
        site.draft = doc
        site.draft_rev += 1
    else:
        site = Site(business_id=biz.id, slug=unique_slug(db, doc["data"]["business"]["name"], biz.id), draft=doc)
        db.add(site)
    biz.status = "live" if site.published else "site"
    db.commit()
    return site, report


def propose(db: Session, site: Site, ops: list[dict], *, request: str, summary: str, kind: str, source: str) -> Proposal:
    """Validate ops against the current draft and store the proposal. Nothing is applied yet."""
    preview, changes = O.apply(site.draft, ops)
    p = Proposal(business_id=site.business_id, kind=kind, request=request[:2000], summary=summary[:400],
                 ops=ops, changes=changes, source=source)
    db.add(p)
    db.commit()
    p._preview = preview  # type: ignore[attr-defined]
    return p


def apply_proposal(db: Session, site: Site, p: Proposal) -> dict:
    if p.status != "pending":
        raise O.OpError("This change was already handled.")
    new_doc, changes = O.apply(site.draft, p.ops)  # re-apply on the latest draft
    _snapshot(db, site, p.summary or p.request or "Change")
    site.draft = new_doc
    site.draft_rev += 1
    p.status = "applied"
    went_live = False
    if site.published is not None and O.is_data_only(p.ops):
        _publish(site)  # daily updates go live straight away
        went_live = True
    db.commit()
    return {"changes": changes, "went_live": went_live}


def apply_direct(db: Session, site: Site, ops: list[dict], note: str) -> dict:
    """Instant, deterministic edits from the UI (e.g. cycle layout). Still snapshot for undo."""
    new_doc, changes = O.apply(site.draft, ops)
    if not changes:
        return {"changes": [], "went_live": False}
    _snapshot(db, site, note)
    site.draft = new_doc
    site.draft_rev += 1
    went_live = False
    if site.published is not None and O.is_data_only(ops):
        _publish(site)
        went_live = True
    db.commit()
    return {"changes": changes, "went_live": went_live}


def undo(db: Session, site: Site) -> SiteVersion | None:
    last = (db.query(SiteVersion).filter(SiteVersion.business_id == site.business_id)
            .order_by(SiteVersion.id.desc()).first())
    if not last:
        return None
    was_live = site.published is not None and site.published_rev == site.draft_rev
    site.draft = last.doc
    site.draft_rev += 1
    if was_live:
        _publish(site)
    db.delete(last)
    db.commit()
    return last


def _publish(site: Site) -> None:
    site.published = site.draft
    site.published_rev = site.draft_rev
    site.published_at = datetime.now(timezone.utc)


def publish(db: Session, site: Site, biz: Business) -> None:
    _publish(site)
    biz.status = "live"
    db.commit()


def state(site: Site, biz: Business, db: Session) -> dict:
    versions = db.query(SiteVersion).filter(SiteVersion.business_id == site.business_id).count()
    return {
        "business_id": site.business_id,
        "slug": site.slug,
        "doc": site.draft,
        "published": site.published is not None,
        "published_at": site.published_at,
        "unpublished_changes": site.published is None or site.published_rev != site.draft_rev,
        "can_undo": versions > 0,
        "archetype": biz.archetype,
    }


def proposal_out(p: Proposal) -> dict:
    out = {"id": p.id, "kind": p.kind, "summary": p.summary, "changes": p.changes, "status": p.status, "source": p.source,
           "data_only": O.is_data_only(p.ops)}
    if hasattr(p, "_preview"):
        out["preview"] = p._preview
    return out
