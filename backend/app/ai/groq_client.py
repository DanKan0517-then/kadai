"""Thin Groq client: JSON-only chat calls with retries, plus Whisper transcription.

Every caller must handle AIUnavailable and fall back to a deterministic path,
so the product keeps working without a key or when the free tier rate-limits.
"""

from __future__ import annotations

import json
import logging
import os
import time

import httpx

log = logging.getLogger("groq")

BASE_URL = "https://api.groq.com/openai/v1"
FAST_MODEL = os.getenv("GROQ_FAST_MODEL", "llama-3.1-8b-instant")
SMART_MODEL = os.getenv("GROQ_SMART_MODEL", "llama-3.3-70b-versatile")
WHISPER_MODEL = os.getenv("GROQ_WHISPER_MODEL", "whisper-large-v3-turbo")


class AIUnavailable(Exception):
    pass


def api_key() -> str | None:
    key = os.getenv("GROQ_API_KEY", "").strip()
    return key or None


def ai_mode() -> str:
    return "groq" if api_key() else "offline"


def chat_json(
    system: str,
    user: str,
    *,
    model: str | None = None,
    temperature: float = 0.4,
    max_tokens: int = 600,
    retries: int = 2,
) -> dict:
    key = api_key()
    if not key:
        raise AIUnavailable("no GROQ_API_KEY set")

    payload = {
        "model": model or FAST_MODEL,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "temperature": temperature,
        "max_tokens": max_tokens,
        "response_format": {"type": "json_object"},
    }
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            r = httpx.post(
                f"{BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {key}"},
                json=payload,
                timeout=20,
            )
            if r.status_code in (429, 500, 502, 503) and attempt < retries:
                time.sleep(0.8 * (attempt + 1))
                continue
            r.raise_for_status()
            content = r.json()["choices"][0]["message"]["content"]
            return json.loads(content)
        except (httpx.HTTPError, KeyError, json.JSONDecodeError) as e:
            last_err = e
            if attempt < retries:
                time.sleep(0.5 * (attempt + 1))
    log.warning("Groq call failed: %s", last_err)
    raise AIUnavailable(str(last_err))


def transcribe(filename: str, data: bytes, content_type: str) -> str:
    key = api_key()
    if not key:
        raise AIUnavailable("no GROQ_API_KEY set")
    try:
        r = httpx.post(
            f"{BASE_URL}/audio/transcriptions",
            headers={"Authorization": f"Bearer {key}"},
            files={"file": (filename, data, content_type)},
            data={"model": WHISPER_MODEL, "response_format": "json", "language": "en"},
            timeout=60,
        )
        r.raise_for_status()
        return r.json().get("text", "").strip()
    except httpx.HTTPError as e:
        raise AIUnavailable(str(e)) from e


def parallel(tasks: dict) -> dict:
    """Run several independent AI steps at once. Values are callables; failures come back as exceptions."""
    from concurrent.futures import ThreadPoolExecutor

    out: dict = {}
    if not tasks:
        return out
    with ThreadPoolExecutor(max_workers=min(6, len(tasks))) as pool:
        futures = {k: pool.submit(fn) for k, fn in tasks.items()}
        for k, f in futures.items():
            try:
                out[k] = f.result()
            except Exception as e:  # noqa: BLE001 - each step has its own fallback
                out[k] = e
    return out
