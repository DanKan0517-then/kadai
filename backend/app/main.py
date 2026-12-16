import logging
import os

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402

from .db import Base, engine  # noqa: E402
from .routers import interview, public, sites  # noqa: E402

logging.basicConfig(level=logging.INFO)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Kadai API", version="0.2.0")

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=os.getenv("CORS_ORIGIN_REGEX") or None,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(interview.router)
app.include_router(sites.router)
app.include_router(public.router)


@app.get("/health")
def health():
    return {"ok": True}


if os.getenv("SEED_DEMO", "").lower() in ("1", "true", "yes"):
    from .seed import seed_demo  # noqa: E402

    seed_demo()
