"""Automatic image selection.

A curated library of free-licence Unsplash photos (Unsplash License: free for
commercial use, no attribution required), tagged by what they show. Items and
sections are matched to photos by keyword overlap, and each page avoids
repeating a photo. Owner uploads always win over stock.
"""

from __future__ import annotations

import re

U = "https://images.unsplash.com/"

LIBRARY: list[dict] = [
    # croissants & viennoiserie
    {"id": "photo-1623334044303-241021148842", "alt": "Croissants piled on a table", "tags": "croissant croissants pastry viennoiserie butter breakfast"},
    {"id": "photo-1555507036-ab1f4038808a", "alt": "Two golden croissants", "tags": "croissant croissants pastry butter flaky"},
    {"id": "photo-1691480162735-9b91238080f6", "alt": "A croissant on a white surface", "tags": "croissant pastry minimal"},
    {"id": "photo-1530610476181-d83430b64dcd", "alt": "Croissant on a steel tray", "tags": "croissant pastry tray bakery"},
    {"id": "photo-1693483640461-267d788b6148", "alt": "Croissants lined up on a baking sheet", "tags": "croissant croissants baking tray oven fresh batch"},
    {"id": "photo-1700915704616-b455b3679024", "alt": "A pile of croissants", "tags": "croissant croissants pastries display"},
    {"id": "photo-1612366747681-e4ca6992b1e9", "alt": "Bread on a wooden tray beside a mug", "tags": "breakfast bread coffee mug morning cafe"},
    # bread
    {"id": "photo-1613396874083-2d5fbe59ae79", "alt": "Baker holding a sourdough loaf", "tags": "bread sourdough loaf baker artisan hands"},
    {"id": "photo-1590301157172-7ba48dd1c2b2", "alt": "Loaves of bread on a wooden table", "tags": "bread loaf loaves sourdough artisan"},
    {"id": "photo-1559811814-e2c57b5e69df", "alt": "Sliced bread beside a bread knife", "tags": "bread sliced loaf sandwich toast"},
    {"id": "photo-1549413468-cd78edb7e75c", "alt": "Baked bread on jute", "tags": "bread rustic loaf baguette artisan"},
    {"id": "photo-1597604391235-a7429b4b350c", "alt": "Bread on a chopping board", "tags": "bread loaf sourdough rye"},
    {"id": "photo-1586657263857-346c4b712ff5", "alt": "Almond croissants on a cooling rack", "tags": "croissant croissants almond pastry pastries rack"},
    # cakes
    {"id": "photo-1540337706094-da10342c93d8", "alt": "Moist chocolate cake with chocolate frosting", "tags": "cake chocolate truffle fudge ganache dark birthday slice"},
    {"id": "photo-1747576660180-f3b789cb0f7a", "alt": "Birthday cake decorated with flowers", "tags": "cake birthday custom celebration flowers floral cream designer"},
    {"id": "photo-1788281802554-10fd7c678a08", "alt": "White cake with pink icing roses", "tags": "cake custom birthday anniversary roses pink white vanilla celebration designer"},
    {"id": "photo-1785837623659-34c62ab510d6", "alt": "Three-tier cake with berries and figs", "tags": "cake tier wedding celebration berries custom naked fruit"},
    # cupcakes
    {"id": "photo-1614707267537-b85aaf00c4b7", "alt": "Cupcake with white icing", "tags": "cupcake cupcakes red velvet icing"},
    {"id": "photo-1563729784474-d77dbb933a9e", "alt": "Baked cupcakes", "tags": "cupcake cupcakes muffin muffins vanilla"},
    {"id": "photo-1603532648955-039310d9ed75", "alt": "Chocolate cupcake with hazelnut cream", "tags": "cupcake chocolate hazelnut nutella truffle"},
    {"id": "photo-1486427944299-d1955d23e34d", "alt": "Cupcakes with teal icing and sprinkles", "tags": "cupcakes kids party sprinkles colourful birthday"},
    {"id": "photo-1621303837174-89787a7d4729", "alt": "Pink and white cake on a plate", "tags": "cake pastry pink strawberry dessert"},
    # brownies & cookies
    {"id": "photo-1515037893149-de7f840978e2", "alt": "Fudgy baked brownies", "tags": "brownie brownies fudge chocolate walnut"},
    {"id": "photo-1461009312844-e80697a81cc7", "alt": "Sliced chocolate brownies", "tags": "brownie brownies chocolate walnut slice"},
    {"id": "photo-1795782385231-7cd3d8fbae0e", "alt": "Stack of chocolate chip cookies", "tags": "cookie cookies chocolate chip biscuit"},
    # coffee & shop
    {"id": "photo-1524240485266-07dd6863d4ae", "alt": "Latte with latte art", "tags": "coffee latte cappuccino cafe beverage drink filter"},
    {"id": "photo-1628358645818-f357f71cb403", "alt": "Bakery shop display counter", "tags": "shop interior display counter storefront bakery"},
    {"id": "photo-1649675602217-416a4fafcecb", "alt": "Baker's hands making bread", "tags": "baker hands dough kneading story handmade process"},
    {"id": "photo-1561668038-2742fcef75d7", "alt": "Hands kneading dough with flour", "tags": "baker hands dough flour kneading handmade process"},
]

_BY_ID = {p["id"]: p for p in LIBRARY}


def url(photo_id: str, w: int = 1200) -> str:
    return f"{U}{photo_id}?auto=format&fit=crop&w={w}&q=80"


def as_image(photo_id: str, w: int = 1200) -> dict:
    p = _BY_ID.get(photo_id, {"alt": ""})
    return {"src": url(photo_id, w), "alt": p["alt"], "source": "library", "id": photo_id}


def _words(text: str) -> set[str]:
    words = set(re.findall(r"[a-z]+", text.lower()))
    # crude singularisation so "brownies" matches "brownie"
    return words | {w[:-1] for w in words if w.endswith("s") and len(w) > 4}


def rank(query: str, exclude: set[str] | None = None, limit: int = 8) -> list[dict]:
    q = _words(query)
    exclude = exclude or set()
    scored = []
    for i, p in enumerate(LIBRARY):
        tags = _words(p["tags"])
        score = len(q & tags) * 10 - i * 0.01
        if p["id"] in exclude:
            score -= 5
        scored.append((score, p))
    scored.sort(key=lambda s: -s[0])
    return [p for s, p in scored[:limit]]


def pick(query: str, used: set[str], fallback_tags: str = "bakery pastry") -> dict:
    """Best photo for a query that isn't used yet on this page."""
    for p in rank(query, used, limit=len(LIBRARY)):
        if p["id"] not in used and len(_words(query) & _words(p["tags"])) > 0:
            used.add(p["id"])
            return as_image(p["id"])
    for p in rank(fallback_tags, used, limit=len(LIBRARY)):
        if p["id"] not in used:
            used.add(p["id"])
            return as_image(p["id"])
    return as_image(LIBRARY[0]["id"])


def suggestions(query: str, limit: int = 8) -> list[dict]:
    return [as_image(p["id"], 600) | {"full": url(p["id"])} for p in rank(query or "bakery", limit=limit)]
