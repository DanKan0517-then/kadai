import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["GROQ_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402

from app.ai import groq_client  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app)

BAKERY = "We're called Butter & Bloom, a home bakery in Anna Nagar. We make croissants, brownies and custom birthday cakes."
GYM = "I run Iron Republic, a strength gym in Velachery with personal trainers and CrossFit classes."

HOURS = {d: {"open": d != "sun", "from": "08:00", "to": "21:00"} for d in
         ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]}


def answer_for(q):
    ui, cfg = q["ui"], q["config"]
    if ui == "this_or_that":
        return cfg["options"][0]["id"]
    if ui == "chips":
        return cfg["options"][:1] if cfg.get("single") else cfg["options"][:2]
    if ui == "quick_list":
        k = [c["key"] for c in cfg["columns"]]
        row = {k[0]: "Croissant"}
        if len(k) > 1:
            row[k[1]] = "80"
        return [row]
    if ui == "text":
        return "Everything is baked fresh every morning. We remember regulars. Eggless options always."
    if ui == "sliders":
        return {s["id"]: 20 for s in cfg["sliders"]}
    if ui == "rank":
        return list(reversed(cfg["items"]))
    if ui == "hours":
        return HOURS
    if ui == "contact":
        return {"phone": "+91 98765 43210", "whatsapp": True, "address": "12 2nd Ave, Anna Nagar", "instagram": "@butterbloom"}
    raise AssertionError(ui)


def test_bakery_full_flow_offline():
    r = client.post("/api/interview/start", json={"opener": BAKERY})
    assert r.status_code == 200, r.text
    s = r.json()
    assert s["archetype"]["id"] == "bakery_cafe"
    assert s["identity"]["name"] == "Butter & Bloom"
    assert s["ai_mode"] == "offline"
    assert s["question"]["key"] == "vibe"
    bid = s["business_id"]

    # Refreshing returns the same open question, not a new one.
    again = client.get(f"/api/interview/{bid}").json()
    assert again["question"]["turn_id"] == s["question"]["turn_id"]

    seen = []
    skipped_one = False
    while s["question"]:
        q = s["question"]
        seen.append(q["key"])
        if q["key"] == "priorities" and not skipped_one:
            skipped_one = True
            r = client.post(f"/api/interview/{bid}/answer", json={"turn_id": q["turn_id"], "skip": True})
        else:
            r = client.post(f"/api/interview/{bid}/answer", json={"turn_id": q["turn_id"], "value": answer_for(q)})
        assert r.status_code == 200, r.text
        s = r.json()

    assert s["status"] == "review"
    assert "custom_orders" in seen and len(seen) == s["total"] == 10
    assert s["style"]["font_heading"] == "Fraunces"
    assert s["insights"]["selling_points"]
    facts = {f["key"]: f["summary"] for f in s["facts"]}
    assert facts["hours"] == "Mon–Sat 08:00–21:00 · Sun Closed"
    assert facts["offerings"] == "Croissant ₹80"
    assert "priorities" not in facts

    # Edit a skipped question from review.
    s = client.get(f"/api/interview/{bid}/slot/priorities").json()
    q = s["question"]
    s = client.post(f"/api/interview/{bid}/answer", json={"turn_id": q["turn_id"], "value": answer_for(q)}).json()
    assert s["question"] is None and s["status"] == "review"
    assert any(f["key"] == "priorities" for f in s["facts"])

    hist = client.get(f"/api/interview/{bid}/history").json()
    assert hist[0]["slot"] == "opener" and len(hist) >= 11


def test_validation_errors():
    s = client.post("/api/interview/start", json={"opener": GYM}).json()
    assert s["archetype"]["id"] == "fitness"
    bid, q = s["business_id"], s["question"]
    r = client.post(f"/api/interview/{bid}/answer", json={"turn_id": q["turn_id"], "value": "nope"})
    assert r.status_code == 422


def test_change_archetype_keeps_portable_answers():
    s = client.post("/api/interview/start", json={"opener": "Sri Jayasakthi Electricals sells wires, switches and fans."}).json()
    bid = s["business_id"]
    assert s["archetype"]["id"] == "retail_shop"
    q = s["question"]
    s = client.post(f"/api/interview/{bid}/answer", json={"turn_id": q["turn_id"], "value": answer_for(q)}).json()
    s = client.post(f"/api/interview/{bid}/archetype", json={"archetype": "home_services"}).json()
    assert s["archetype"]["id"] == "home_services"
    assert s["question"]["key"] == "vibe"


def test_groq_path_is_validated(monkeypatch):
    calls = []

    def fake(system, user, **kw):
        calls.append(system[:30])
        if "classify" in system:
            return {"archetype": "salon_beauty", "confidence": 0.93, "name": "Glow Studio",
                    "one_liner": "Unisex salon for hair and bridal makeup", "location": "Adyar",
                    "mentioned_items": ["Haircut", "Bridal makeup"]}
        return {"lead_in": "", "question": "Which look fits Glow Studio better?",
                "helper": "Go with your gut.", "extra_options": ["Hacked option"]}

    monkeypatch.setattr(groq_client, "api_key", lambda: "test")
    monkeypatch.setattr("app.ai.interviewer.chat_json", fake)
    s = client.post("/api/interview/start", json={"opener": "Glow Studio, unisex salon in Adyar."}).json()
    assert s["archetype"]["id"] == "salon_beauty" and s["ai_mode"] == "groq"
    assert s["question"]["question"] == "Which look fits Glow Studio better?"
    assert s["question"]["source"] == "groq"
    # this_or_that options can't be changed by the model
    assert len(s["question"]["config"]["options"]) == 2
