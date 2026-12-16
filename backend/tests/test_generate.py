"""Phase 2: generation, daily updates (preview -> apply -> undo), section edits, publish,
customer assistant, leads, insights and marketing. Runs fully offline (no Groq key)."""

import os
import tempfile
from datetime import timedelta

os.environ.setdefault("DATABASE_URL", f"sqlite:///{tempfile.mkdtemp()}/test.db")
os.environ["GROQ_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402

from app.ai.updates import parse_date, parse_offline, today  # noqa: E402
from app.main import app  # noqa: E402

c = TestClient(app)

BAKERY = "We're called Butter & Bloom, a home bakery in Anna Nagar. Croissants, brownies and custom birthday cakes."
MENU = [
    {"name": "Butter croissant", "price": "80", "note": "Best seller"},
    {"name": "Fudge brownie", "price": "60", "note": "Eggless available"},
    {"name": "Chocolate truffle cake", "price": "650", "note": "per kg"},
    {"name": "Red velvet cupcake", "price": "90", "note": ""},
    {"name": "Sourdough loaf", "price": "220", "note": ""},
]
HOURS = {d: {"open": d != "sun", "from": "08:00", "to": "21:00"} for d in ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]}


def answer_for(q):
    ui, cfg, key = q["ui"], q["config"], q["key"]
    if key == "offerings":
        return MENU
    if ui == "this_or_that":
        return cfg["options"][0]["id"]
    if ui == "chips":
        return cfg["options"][1:2] if cfg.get("single") else cfg["options"][:2]
    if ui == "quick_list":
        return [{cfg["columns"][0]["key"]: "Item"}]
    if ui == "text":
        return "Everything is baked fresh at 6am in small batches. We use real butter, never margarine. Most cakes can be made eggless."
    if ui == "sliders":
        return {s["id"]: 70 for s in cfg["sliders"]}
    if ui == "rank":
        return cfg["items"]
    if ui == "hours":
        return HOURS
    if ui == "contact":
        return {"phone": "98400 12345", "whatsapp": True, "address": "14, 3rd Main Road, Anna Nagar West, Chennai", "instagram": "butterandbloom"}


def onboard() -> str:
    s = c.post("/api/interview/start", json={"opener": BAKERY}).json()
    bid = s["business_id"]
    while s["question"]:
        q = s["question"]
        s = c.post(f"/api/interview/{bid}/answer", json={"turn_id": q["turn_id"], "value": answer_for(q)}).json()
    assert s["status"] == "review"
    return bid


def ask(bid, message):
    r = c.post(f"/api/sites/{bid}/assistant", json={"message": message})
    assert r.status_code == 200, r.text
    return r.json()


def test_full_bakery_flow():
    bid = onboard()

    # Generation
    r = c.post(f"/api/sites/{bid}/generate")
    assert r.status_code == 200, r.text
    site = r.json()
    doc = site["doc"]
    types = [s["type"] for s in doc["sections"]]
    for t in ["hero", "menu", "custom_cakes", "story", "gallery", "visit", "faq", "offers", "cta_band"]:
        assert t in types, t
    assert doc["theme"]["font_heading"] == "Fraunces"
    assert len(doc["data"]["menu"]) == 5
    croissant = next(i for i in doc["data"]["menu"] if i["name"] == "Butter croissant")
    assert croissant["tags"] == ["bestseller"] and croissant["category"] == "Pastries" and "croissant" in croissant["image"]["alt"].lower()
    brownie = next(i for i in doc["data"]["menu"] if i["name"] == "Fudge brownie")
    assert brownie["tags"] == ["eggless"]
    assert doc["content"]["hero"]["image"]["src"].startswith("https://images.unsplash.com/")
    gallery_ids = [g["id"] for g in doc["content"]["gallery"]["images"]]
    assert len(set(gallery_ids)) == len(gallery_ids) == 6
    assert any("custom" in f["q"].lower() for f in doc["data"]["faqs"])
    assert site["published"] is False and site["slug"] == "butter-and-bloom"

    # Daily update: add an item -> proposal with preview, nothing applied yet
    out = ask(bid, "add chocolate walnut brownie for 120 rupees")
    p = out["proposal"]
    assert p and p["changes"][0]["label"] == "Add Chocolate walnut brownie" and p["data_only"]
    assert any(i["name"] == "Chocolate walnut brownie" for i in p["preview"]["data"]["menu"])
    assert len(c.get(f"/api/sites/{bid}").json()["doc"]["data"]["menu"]) == 5  # not applied
    site = c.post(f"/api/sites/{bid}/proposals/{p['id']}/apply").json()
    assert len(site["doc"]["data"]["menu"]) == 6 and site["can_undo"]

    # Undo restores
    site = c.post(f"/api/sites/{bid}/undo").json()
    assert len(site["doc"]["data"]["menu"]) == 5

    # Publish, then data updates go live immediately
    site = c.post(f"/api/sites/{bid}/publish").json()
    assert site["published"] and not site["unpublished_changes"]
    pub = c.get("/api/public/butter-and-bloom").json()
    assert pub["doc"]["data"]["business"]["name"] == "Butter & Bloom"

    out = ask(bid, "croissants are 90 now")
    assert out["proposal"]["changes"][0]["before"] == "₹80" and out["proposal"]["changes"][0]["after"] == "₹90"
    site = c.post(f"/api/sites/{bid}/proposals/{out['proposal']['id']}/apply").json()
    assert site["went_live"]
    pub = c.get("/api/public/butter-and-bloom").json()
    assert next(i for i in pub["doc"]["data"]["menu"] if i["name"] == "Butter croissant")["price"] == 90

    out = ask(bid, "we are closed tomorrow for Pongal")
    sh = out["proposal"]["preview"]["data"]["special_hours"][0]
    assert sh["date"] == (today() + timedelta(days=1)).isoformat() and sh["closed"] and sh["note"] == "Pongal"
    c.post(f"/api/sites/{bid}/proposals/{out['proposal']['id']}/apply")

    out = ask(bid, "fudge brownie is sold out")
    assert out["proposal"]["changes"][0]["after"] == "Sold out"
    out = ask(bid, "20% off on cakes till sunday")
    assert out["proposal"]["preview"]["data"]["offers"][0]["badge"] == "20% off"
    out = ask(bid, "pineapple tart is 50")
    assert out["proposal"] is None and "couldn't find" in out["clarify"]

    # Section edits: deterministic layout cycle, direct text edit
    before = next(s for s in site["doc"]["sections"] if s["id"] == "menu")["variant"]
    out = c.post(f"/api/sites/{bid}/sections/menu/edit", json={"message": "layout"}).json()
    assert out["proposal"]["kind"] == "design" and not out["proposal"]["data_only"]
    site = c.post(f"/api/sites/{bid}/proposals/{out['proposal']['id']}/apply").json()
    assert next(s for s in site["doc"]["sections"] if s["id"] == "menu")["variant"] != before
    assert site["unpublished_changes"]  # design edits wait for Publish
    site = c.post(f"/api/sites/{bid}/direct", json={"ops": [{"op": "content.update", "section": "hero", "fields": {"headline": "Baked at dawn."}}], "note": "Edit headline"}).json()
    assert site["doc"]["content"]["hero"]["headline"] == "Baked at dawn."
    assert c.post(f"/api/sites/{bid}/direct", json={"ops": [{"op": "section.variant", "section": "hero", "variant": "nope"}]}).status_code == 422

    # Customer assistant answers from real data and logs what it couldn't answer
    c.post(f"/api/sites/{bid}/publish")
    chat = lambda m: c.post("/api/public/butter-and-bloom/chat", json={"session_id": "test-1", "messages": [{"role": "user", "content": m}]}).json()  # noqa: E731
    assert "₹90" in chat("How much is the butter croissant?")["reply"]
    assert "closed" in chat("are you open tomorrow?")["reply"].lower()
    assert "Anna Nagar" in chat("where are you located")["reply"]
    assert "eggless" in chat("is the fudge brownie eggless?")["reply"].lower()
    r = chat("do you have parking for cars")
    assert "passed your question" in r["reply"]
    assert chat("I want to order a cake")["actions"][0]["type"] == "open_order"

    # Order form -> lead with server-side prices + WhatsApp link to the owner
    r = c.post("/api/public/butter-and-bloom/leads", json={"kind": "order", "name": "Priya", "phone": "9876543210",
                                                              "items": [{"name": "Butter croissant", "qty": 4, "price": 1}], "fulfilment": "pickup",
                                                              "preferred_date": "Saturday"}).json()
    assert r["total"] == 360 and r["whatsapp_url"].startswith("https://wa.me/919840012345?text=")
    inbox = c.get(f"/api/sites/{bid}/leads").json()
    assert inbox["leads"][0]["name"] == "Priya" and inbox["questions"][0]["question"] == "do you have parking for cars"

    # Insights, offers, marketing
    ins = c.get(f"/api/sites/{bid}/insights").json()
    ids = [i["id"] for i in ins["items"]]
    assert "photos" in ids and "questions" in ids and 0 < ins["score"] <= 100
    ideas = c.post(f"/api/sites/{bid}/offers/ideas", json={"goal": "slow weekdays"}).json()["ideas"]
    assert ideas and all(i["title"] and i["ends_on"] for i in ideas)
    mk = c.post(f"/api/sites/{bid}/marketing", json={"subject": "Christmas plum cake pre-orders are open"}).json()
    assert "butter-and-bloom" in mk["whatsapp"] and mk["whatsapp_share"].startswith("https://wa.me/?text=")

    # Images endpoint
    imgs = c.get(f"/api/sites/{bid}/images?q=chocolate cake").json()
    assert "chocolate" in imgs["library"][0]["alt"].lower()


def test_date_parsing():
    base = today()
    assert parse_date("tomorrow", base) == base + timedelta(days=1)
    d = parse_date("closed on 25th december", base)
    assert d.month == 12 and d.day == 25
    assert parse_date("next sunday", base).weekday() == 6


def test_offline_parser_shapes():
    doc = {"data": {"menu": [{"id": "item_1", "name": "Butter croissant", "price": 80}], "offers": [], "special_hours": [], "hours": {}, "contact": {}, "delivery": {}}, "sections": []}
    assert parse_offline("Add chocolate truffle cake for 650 rupees", doc)["ops"][0]["item"] == {"name": "Chocolate truffle cake", "price": 650.0, "description": "", "tags": []}
    assert parse_offline("change croissant price to 95", doc)["ops"][0]["fields"]["price"] == 95.0
    assert parse_offline("we now do home delivery within 3 km", doc)["ops"][0]["available"] is True


def test_groq_paths_are_validated(monkeypatch):
    """Mock Groq: AI ops still go through validation; bad ops become a clarifying question."""
    from app.ai import groq_client

    bid = onboard()
    c.post(f"/api/sites/{bid}/generate")
    monkeypatch.setattr(groq_client, "api_key", lambda: "test")

    def fake(system, user, **kw):
        if "Turn the owner's message" in system:
            if "\"message\": \"add truffle" in user:
                return {"reply": "Added it.", "summary": "Add truffle cake",
                        "ops": [{"op": "menu.add", "item": {"name": "Chocolate truffle cake (1 kg)", "price": 650, "tags": ["new", "bogus"]}}]}
            return {"reply": "", "ops": [{"op": "menu.update", "item": "Unicorn bread", "fields": {"price": 5}}]}
        if "clicked one section" in system:
            return {"reply": "Shorter now.", "fields": {"headline": "Butter, flour, love.", "not_a_field": "x"}, "variant": "editorial",
                    "theme": None, "image_query": None, "summary": "Punchier hero"}
        if "assistant on a small bakery" in system:
            return {"reply": "Done! The owner will confirm.", "intent": "order", "unanswered": False, "ready": True,
                    "lead": {"name": "Arun", "phone": "9876500000", "items": [{"name": "Fudge brownie", "qty": 6}], "fulfilment": "pickup", "date": "Sat"}}
        raise groq_client.AIUnavailable("not mocked")

    for mod in ("app.ai.updates", "app.ai.section_editor", "app.ai.chatbot"):
        monkeypatch.setattr(f"{mod}.chat_json", fake)

    out = c.post(f"/api/sites/{bid}/assistant", json={"message": "add truffle cake 650"}).json()
    item = next(i for i in out["proposal"]["preview"]["data"]["menu"] if i["name"].startswith("Chocolate truffle cake (1"))
    assert item["tags"] == ["new"] and item["price"] == 650  # bogus tag dropped

    out = c.post(f"/api/sites/{bid}/assistant", json={"message": "unicorn bread is 5"}).json()
    assert out["proposal"] is None and "Unicorn bread" in out["clarify"]

    out = c.post(f"/api/sites/{bid}/sections/hero/edit", json={"message": "make it punchier"}).json()
    labels = [ch["label"] for ch in out["proposal"]["changes"]]
    assert labels[0] == "Headline" and "Not a field" not in labels

    slug = c.post(f"/api/sites/{bid}/publish").json()["slug"]
    r = c.post(f"/api/public/{slug}/chat", json={"session_id": "sess-2", "messages": [{"role": "user", "content": "6 brownies for Saturday, Arun 9876500000"}]}).json()
    assert r.get("lead_created") and r["whatsapp_url"], r
    lead = c.get(f"/api/sites/{bid}/leads").json()["leads"][0]
    assert lead["source"] == "chatbot" and lead["total"] == 360
