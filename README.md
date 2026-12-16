# Kadai: a website builder that interviews you

Business owners don't write prompts. Kadai works out what kind of business you run, then asks the questions that matter for *that* business, one at a time, using visual inputs instead of a chat box. While you answer, your website builds itself live on the right.

> **Status: Phase 1, the onboarding interview.** Website generation, click-to-edit, chat updates and publishing are the next phases.

![Welcome](docs/screenshots/01_welcome.png)

## What works now

- **Business type detection.** Your opening sentence is classified into one of 9 archetypes (bakery & café, gym, salon, clinic, retail, home services, coaching, creative studio, generic). The AI also pulls out the name, location and items you mentioned. You can fix the name or the type in one tap, and the questions adapt.
- **Adaptive interview.** Each archetype has its own checklist of slots, with its own options, wording, columns and one archetype-only question. A bakery is asked about custom cake orders, a gym about trainers, a clinic about doctors.
- **Visual questions.** There are 8 input types: look-and-feel cards that preview the style, chips, an editable menu or price table, sliders, drag-to-rank, an hours picker with presets, a contact form, and text with voice input (Groq Whisper).
- **Live preview.** Your site renders at desktop width and scales into the side panel. Hovering a look restyles it instantly, menu rows appear as you type, and hours and contact fill in as you go.
- **Saved state.** Every question and answer is stored in SQLite. Refreshing resumes the exact same question without another AI call. You can go back, skip ("Let AI decide"), or edit any answer from the review screen.
- **Business DNA.** Answers become a structured profile plus a short summary for each answer. The AI extracts real selling points and a tagline from free text, and never invents claims.

![Interview](docs/screenshots/02_vibe.png)

## How the AI is used (and why it's constrained)

| Step | Model | Can change | Can't change |
|---|---|---|---|
| Classify opener | `llama-3.1-8b-instant` | archetype, name, one-liner, location, items mentioned | anything outside the archetype list |
| Phrase next question | `llama-3.1-8b-instant` | wording, a lead-in reacting to your last answer, up to 3 extra chip options | which slot is asked, the input type, the look options |
| Read "what makes you different" | `llama-3.3-70b-versatile` | selling points (max 3), tagline | can't add claims you didn't make |

**Design decisions**

- **Slot-filling, not free-form questions.** The AI phrases questions, but the checklist of what a website needs lives in code (`backend/app/archetypes.py`). That means no drifting, no repeated questions and nothing missed.
- **Every AI call is optional.** Each step validates the model's JSON and falls back to a deterministic version on any error, rate limit or missing key. With no `GROQ_API_KEY` the whole flow still works in *Offline mode*, using keyword classification and the written questions.
- **Colours are computed, not generated.** A look is a hue, saturation, font pair and corner style. The palette is derived in `frontend/src/lib/theme.ts`, so contrast stays readable.
- **SQLite + SQLAlchemy.** Zero setup for reviewers. Swap `DATABASE_URL` to use Postgres.

![Menu](docs/screenshots/05_menu.png)

## Run it

**Backend** (Python 3.11+)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # paste your free Groq key, or leave empty for offline mode
uvicorn app.main:app --reload --port 8000
```

**Frontend** (Node 20+)

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000
npm run dev                 # http://localhost:5173
```

**Tests:** `cd backend && pytest -q`. They cover the full bakery flow, validation, changing the business type and the Groq path (mocked).

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/meta` | AI mode + archetype list |
| POST | `/api/interview/start` | `{opener}` → classify, create business, first question |
| GET | `/api/interview/{id}` | current state (resumes the open question) |
| POST | `/api/interview/{id}/answer` | `{turn_id, value}` or `{turn_id, skip: true}` |
| GET | `/api/interview/{id}/slot/{key}` | reopen a question to edit it |
| POST | `/api/interview/{id}/archetype` | change business type; portable answers are kept |
| PATCH | `/api/interview/{id}/identity` | rename |
| GET | `/api/interview/{id}/history` | full question/answer log |
| POST | `/api/transcribe` | voice → text (Groq Whisper) |

## Project layout

```
backend/app/
  archetypes.py        archetypes + their interview slots
  engine.py            state machine: next slot, answers, edits, client state
  answers.py           validation + one-line summaries per input type
  ai/groq_client.py    JSON-only Groq calls with retries, Whisper
  ai/interviewer.py    classify, phrase questions, extract insights (+ offline fallbacks)
  models.py            Business, InterviewTurn
frontend/src/
  components/inputs/   the 8 visual question types
  components/LivePreview.tsx   the site that builds itself
  lib/theme.ts         style → palette and CSS variables
  store.ts             zustand store, resume via localStorage
```

![Review](docs/screenshots/12_review.png)

## Next phases

1. Generate the full site JSON from the DNA (art director + copywriter), rendered by a section/variant component library.
2. Click any section to edit it with AI; chat updates ("croissants are ₹80 now", "closed Sunday").
3. Publish to `/s/{slug}`, plus a visitor assistant, leads inbox and weekly "what customers asked" insights.
