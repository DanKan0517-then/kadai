# Kadai

**An AI-powered website builder and business assistant for small businesses.**

Kadai helps non-technical business owners create, publish and manage a website through a guided conversation. Instead of asking owners to write a prompt or use a complicated editor, Kadai interviews them, learns how their business works, builds a tailored website and lets them make day-to-day changes in natural language.

## Live demo

- **Studio:** https://kadai-web-q9w1.onrender.com
- **Demo bakery website:** https://kadai-web-q9w1.onrender.com/s/butter-and-bloom
- **Backend health check:** https://kadai-api-q9w1.onrender.com/health
- **Repository:** https://github.com/DanKan0517-then/kadai

The seeded demo business is **Butter & Bloom**, a bakery example. Use it to explore the published website, customer assistant and owner studio. Do not publish private owner-access links in public documentation.

## Product walkthrough

1. **Guided onboarding:** The owner describes their business in ordinary language. Kadai identifies a business archetype and asks relevant questions one at a time. The interview uses visual inputs such as choice cards, chips, sliders, editable lists, opening-hours controls and text/voice input.
2. **Business DNA:** Answers are saved as a structured business profile. This captures the business identity, audience, products, style, differentiators, priorities, hours and contact information.
3. **Website generation:** Kadai uses the profile to create a structured website document. React components render that document into a website with sections and design choices suited to the business.
4. **AI design assistant:** The owner can select a section and describe a change, such as rewriting its content or trying another layout. The change is prepared as a proposal.
5. **Conversational business updates:** The owner can request updates such as adding a product, changing a price or updating opening hours. Kadai converts the request into validated operations and shows a preview before applying it.
6. **Preview, apply and undo:** Proposed changes do not alter the live draft until the owner applies them. Applied changes can be reverted using saved site versions. Publishing copies the current draft to the public version.
7. **Customer assistant and leads:** Visitors can ask questions about the published business information. The site can collect orders and enquiries; owners can review leads and unanswered questions in the studio.
8. **Business tools:** The studio includes business insights, offer ideas, marketing copy for channels such as WhatsApp and Instagram, image suggestions and an inbox.

## Architecture

Kadai is split into a React frontend and a FastAPI backend. The backend owns the interview state, business data, AI calls, website documents, proposals, publishing and visitor interactions.

~~~text
kadai/
├── backend/
│   ├── app/
│   │   ├── ai/             # Groq integration and AI workflows
│   │   ├── routers/        # Interview, owner-site and public APIs
│   │   ├── site/           # Site generation, operations and image helpers
│   │   ├── archetypes.py   # Business types and interview slots
│   │   ├── engine.py       # Interview state machine
│   │   ├── models.py       # SQLAlchemy data models
│   │   ├── db.py           # SQLite/PostgreSQL connection
│   │   └── seed.py         # Butter & Bloom demo data
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # Onboarding, review and question inputs
│   │   ├── studio/         # Website editor and owner tools
│   │   ├── lib/            # Frontend utilities and theme helpers
│   │   └── store.ts        # Client state
│   ├── package.json
│   └── .env.example
└── render.yaml             # Render services and database blueprint
~~~

### Main data model

| Model | Purpose |
|---|---|
| Business | Business identity, archetype, status and Business DNA |
| InterviewTurn | Each question, answer, skipped state and AI/offline source |
| Site | Website draft, published document and revision numbers |
| SiteVersion | Snapshots used to restore a previous draft |
| Proposal | Validated operations awaiting apply/discard, or already applied |
| Lead | Orders and enquiries submitted by visitors |
| ChatLog | Visitor questions and whether the assistant answered them |
| Asset | Images uploaded by the business owner |

### Key design decisions

**1. Guided slot-filling instead of free-form prompting**

The interview is driven by business archetypes and predefined information slots. The AI can classify the business and phrase the next question, but the application controls which information is still needed and which input type is appropriate. This reduces repeated or irrelevant questions and makes the interview predictable.

**2. Structured website data instead of LLM-generated frontend code**

The AI works with structured website data and constrained operations. React components render the result. This keeps layout and rendering under application control, makes edits more targeted and avoids executing arbitrary model-generated JSX or HTML.

**3. Proposals before mutations**

Natural-language requests are interpreted into operations, validated against the website data and stored as proposals. The owner sees the proposed changes before applying them. Site-version snapshots support undo. This keeps the owner in control of business-critical information such as prices and opening hours.

**4. Draft and published versions are separate**

The owner edits a draft. Visitors read the published version. Publishing explicitly copies the draft into the public version, so an unapproved draft change does not silently alter the public site.

**5. AI is optional, not a single point of failure**

Groq is used for language-model tasks and Whisper transcription. AI calls request structured JSON and are handled through a shared client. Workflows have deterministic/offline fallbacks where implemented, so the core product can still be explored without a Groq key. Voice transcription requires the Groq key.

**6. SQLite locally, PostgreSQL in production**

The database layer uses SQLAlchemy. Without DATABASE_URL, the backend creates a local SQLite database. Render supplies a PostgreSQL connection string in production. This keeps local setup simple while supporting a hosted relational database.

## Technology stack

| Layer | Technology | Why it is used |
|---|---|---|
| Frontend | React, TypeScript, Vite | Component-based interactive studio and public websites |
| UI | Tailwind CSS, Framer Motion, Lucide | Styling, interaction and icons |
| Client state | Zustand | Shared onboarding and studio state |
| Backend | Python, FastAPI | Typed API endpoints and application workflows |
| Validation | Pydantic | Validate incoming requests and structured data |
| ORM / database | SQLAlchemy, SQLite, PostgreSQL | Persistent business, site, proposal and lead data |
| AI | Groq API | Structured language-model responses |
| Speech | Groq Whisper | Voice transcription |
| Deployment | Render | Frontend, backend and PostgreSQL hosting |

## Run locally

### Requirements

- Python 3.12 recommended
- Node.js 22 recommended
- npm
- A Groq API key is optional for the offline flow and required for Groq-powered responses and voice transcription.

### 1. Clone the repository

~~~bash
git clone https://github.com/DanKan0517-then/kadai.git
cd kadai
~~~

### 2. Start the backend

~~~bash
cd backend
python -m venv .venv

# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
cp .env.example .env
~~~

Add your Groq key to backend/.env if you want to enable Groq-powered features:

~~~env
GROQ_API_KEY=your_groq_api_key
~~~

Then start FastAPI:

~~~bash
uvicorn app.main:app --reload --port 8000
~~~

The API is available at http://localhost:8000. Health check: http://localhost:8000/health.

### 3. Start the frontend

In a second terminal:

~~~bash
cd frontend
npm install
cp .env.example .env
~~~

Set the frontend API URL in frontend/.env:

~~~env
VITE_API_URL=http://localhost:8000
~~~

Then run:

~~~bash
npm run dev
~~~

Open http://localhost:5173.

### 4. Database and demo seed

The backend uses SQLite by default and creates its local database automatically. To seed the Butter & Bloom demo business on startup, set:

~~~env
SEED_DEMO=1
~~~

The Render blueprint sets this for the hosted demo. The seed routine checks whether the demo slug already exists before creating it.

For PostgreSQL, set DATABASE_URL to a PostgreSQL connection string. The application normalizes Render-style PostgreSQL URLs and uses the psycopg driver.

## Environment variables

### Backend

| Variable | Required | Description |
|---|---|---|
| GROQ_API_KEY | No | Enables Groq language-model calls and Whisper transcription. Without it, supported workflows use offline fallbacks. |
| GROQ_FAST_MODEL | No | Fast model; defaults to llama-3.1-8b-instant. |
| GROQ_SMART_MODEL | No | Higher-capability model; defaults to llama-3.3-70b-versatile. |
| GROQ_WHISPER_MODEL | No | Transcription model; defaults to whisper-large-v3-turbo. |
| DATABASE_URL | No | Database connection. Defaults to local SQLite when unset. |
| CORS_ORIGINS | No | Comma-separated exact origins; defaults to http://localhost:5173. |
| CORS_ORIGIN_REGEX | No | Optional origin regex used by the deployed setup. |
| PUBLIC_SITE_URL | No | Base URL used to construct published site links. |
| SEED_DEMO | No | Set to 1 to create the demo bakery if it does not exist. |

### Frontend

| Variable | Required | Description |
|---|---|---|
| VITE_API_URL | Yes | Base URL of the FastAPI backend. |

Never commit API keys, database credentials or private owner-access URLs to the repository.

## Seed data

The repository includes a deterministic demo seed for **Butter & Bloom**, a fictional bakery in Anna Nagar, Chennai. It includes example products, prices, business differentiators, opening hours, contact details and website preferences. The seed creates and publishes the demo site at:

https://kadai-web-q9w1.onrender.com/s/butter-and-bloom

The seed is intended for demonstration and local testing. Replace the sample contact details and business content before using this as a real business website.

## API overview

The FastAPI application exposes these main route groups:

| Area | Example endpoints | Purpose |
|---|---|---|
| Metadata | GET /api/meta | AI mode and supported business archetypes |
| Interview | POST /api/interview/start, GET /api/interview/{id}, POST /api/interview/{id}/answer | Start and continue adaptive onboarding |
| Interview history | GET /api/interview/{id}/history | Retrieve question and answer history |
| Voice | POST /api/transcribe | Transcribe an audio recording |
| Website generation | POST /api/sites/{business_id}/generate | Generate a site from completed Business DNA |
| Owner assistant | POST /api/sites/{business_id}/assistant | Interpret a natural-language business update |
| Section editing | POST /api/sites/{business_id}/sections/{section_id}/edit | Propose a targeted section edit |
| Proposals | POST /api/sites/{business_id}/proposals/{proposal_id}/apply | Apply a proposed change |
| Undo / publish | POST /api/sites/{business_id}/undo, POST /api/sites/{business_id}/publish | Revert the latest change or publish the draft |
| Insights / marketing | GET /api/sites/{business_id}/insights, POST /api/sites/{business_id}/marketing | Business health and promotional copy |
| Public website | GET /api/public/{slug} | Retrieve the published website document |
| Customer assistant | POST /api/public/{slug}/chat | Answer visitor questions using published business data |
| Customer leads | POST /api/public/{slug}/leads | Save an order or enquiry |

Interactive API documentation is available at /docs on the backend.

## Tests

Run backend tests from the backend directory:

~~~bash
cd backend
pytest -q
~~~

The test suite should be run before submitting code changes. Production behaviour should also be checked through the deployed Studio and public demo site; passing unit tests alone does not prove that external integrations or the full browser workflow work.

## Deployment

The repository contains a Render Blueprint in render.yaml. It defines:

- A FastAPI web service rooted at backend/.
- A static frontend service rooted at frontend/.
- A managed PostgreSQL database.
- The backend database connection, public site URL, CORS configuration and demo seed setting.
- The frontend API URL and SPA rewrite.

The deployed frontend and backend are currently hosted on Render. Commits to the configured main branch trigger deployments through the Render Blueprint.

The free Render web service may spin down when idle, so the first request after inactivity can take longer to respond.

## Known limitations and operational notes

- **No conventional account authentication yet.** The owner studio is reopened using a private owner-access link. Treat that link like a password: do not share it publicly or commit it to Git.
- **Groq is an external dependency.** Without GROQ_API_KEY, supported flows use offline behaviour and AI-generated wording may be less capable. Voice transcription requires the key.
- **Free hosting cold starts.** Render free services can sleep after inactivity, delaying the first request.
- **Demo seed is illustrative.** Butter & Bloom uses sample business details and should not be mistaken for a real bakery.
- **External image and speech services depend on availability and configuration.** Verify these integrations in the target deployment environment.
- **Not a full commerce or payment platform.** The current lead and order workflow collects customer details and routes the enquiry to the owner; it is not a payment gateway or inventory/fulfilment system.

## AI-assisted development

AI tools were used as development collaborators during the project, including architecture exploration, implementation assistance, debugging and test planning. The application itself also uses Groq for selected runtime AI workflows.

The implementation keeps application-owned constraints around interview slots, structured website data, validated operations and owner approval rather than delegating unrestricted control to an LLM.

As requested in the assignment, the AI conversation history used during development should be exported and submitted alongside this repository. The README is not a replacement for those original conversations.

## Assignment submission links

- **Source code:** https://github.com/DanKan0517-then/kadai
- **Live Studio:** https://kadai-web-q9w1.onrender.com
- **Published demo:** https://kadai-web-q9w1.onrender.com/s/butter-and-bloom
- **Backend health:** https://kadai-api-q9w1.onrender.com/health

---

Built for the Shyft Studio AI Engineer Intern assignment.
