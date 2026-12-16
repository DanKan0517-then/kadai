"""The website document. Everything the site shows lives here, as structured JSON.

Split on purpose:
  theme     -> how it looks (computed from the DNA, tweakable by AI)
  sections  -> which blocks appear, in what order, with which layout variant
  content   -> the words and images of each block (copywriter output)
  data      -> business facts (menu, prices, hours, offers, contact)

Daily updates only touch `data`; design edits touch theme/sections/content.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

SECTION_TYPES = ["hero", "highlights", "menu", "custom_cakes", "story", "gallery", "offers", "visit", "faq", "cta_band"]

VARIANTS: dict[str, list[str]] = {
    "hero": ["split", "fullbleed", "editorial"],
    "highlights": ["marquee", "row"],
    "menu": ["cards", "board", "showcase"],
    "custom_cakes": ["split", "banner"],
    "story": ["split", "centered"],
    "gallery": ["masonry", "strip"],
    "offers": ["cards"],
    "visit": ["split", "cards"],
    "faq": ["accordion"],
    "cta_band": ["dark", "accent"],
}

SECTION_LABELS = {
    "hero": "Hero", "highlights": "Highlights", "menu": "Menu", "custom_cakes": "Custom cakes",
    "story": "About", "gallery": "Gallery", "offers": "Offers", "visit": "Visit us", "faq": "FAQ",
    "cta_band": "Order banner",
}

FONTS = ["Fraunces", "DM Sans", "Quicksand", "Bebas Neue", "Inter", "Outfit", "Cormorant Garamond",
         "Manrope", "Space Grotesk", "Playfair Display", "Archivo"]

ITEM_TAGS = ["bestseller", "eggless", "new", "signature", "vegan", "seasonal"]


class Image(BaseModel):
    src: str
    alt: str = ""
    source: Literal["library", "upload", "url"] = "library"
    id: str | None = None


class Theme(BaseModel):
    mode: Literal["light", "dark"] = "light"
    hue: int = Field(26, ge=0, le=360)
    sat: int = Field(55, ge=0, le=100)
    font_heading: str = "Fraunces"
    font_body: str = "DM Sans"
    radius: Literal["sharp", "soft", "round"] = "soft"
    texture: Literal["none", "grain"] = "grain"


class Section(BaseModel):
    id: str
    type: str
    variant: str
    hidden: bool = False


class MenuItem(BaseModel):
    id: str
    name: str
    price: float | None = None
    description: str = ""
    category: str = "Bakes"
    tags: list[str] = []
    image: Image | None = None
    available: bool = True
    featured: bool = False


class DayHours(BaseModel):
    open: bool = True
    from_: str = Field("09:00", alias="from")
    to: str = "21:00"

    model_config = {"populate_by_name": True}


class SpecialHours(BaseModel):
    id: str
    date: str  # YYYY-MM-DD
    closed: bool = True
    from_: str | None = Field(None, alias="from")
    to: str | None = None
    note: str = ""

    model_config = {"populate_by_name": True}


class Offer(BaseModel):
    id: str
    title: str
    description: str = ""
    badge: str = ""
    ends_on: str | None = None  # YYYY-MM-DD
    active: bool = True


class Contact(BaseModel):
    phone: str = ""
    whatsapp: bool = True
    address: str = ""
    instagram: str = ""
    email: str = ""


class Faq(BaseModel):
    id: str
    q: str
    a: str


class Data(BaseModel):
    business: dict = {}
    menu: list[MenuItem] = []
    categories: list[str] = []
    hours: dict[str, DayHours] = {}
    special_hours: list[SpecialHours] = []
    offers: list[Offer] = []
    contact: Contact = Contact()
    delivery: dict = {"available": False, "note": ""}
    custom_orders: dict = {"available": True, "notice": ""}
    faqs: list[Faq] = []


class SiteDoc(BaseModel):
    version: int = 1
    theme: Theme
    sections: list[Section]
    content: dict[str, dict]
    data: Data


def validate_doc(doc: dict) -> dict:
    """Round-trip through the schema. Raises pydantic.ValidationError on bad structure."""
    return SiteDoc.model_validate(doc).model_dump(mode="json", by_alias=True)
