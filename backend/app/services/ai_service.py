import httpx
import json
from fastapi import HTTPException
from app.config import get_settings

settings = get_settings()


SYSTEM_PROMPT = """You are a senior business analyst preparing an executive brief.
Your task is to analyse the provided sales data and produce a professional, 
concise narrative summary (300-500 words) suitable for C-suite leadership.

Structure your response as:
1. **Executive Summary** – 2-3 sentence high-level overview
2. **Key Highlights** – 3-5 bullet points of standout metrics
3. **Regional / Category Breakdown** – brief narrative on top performers
4. **Trends & Observations** – patterns, anomalies, or notable changes
5. **Recommendations** – 2-3 actionable next steps

Use professional business language. Format numbers with commas. 
Do NOT include raw data tables—only narrative and bullet points."""


async def generate_summary(data_summary: dict) -> str:
    """Route to the configured AI provider and return the generated summary."""
    provider = settings.ai_provider.lower()

    user_message = _build_user_message(data_summary)

    if provider == "gemini":
        return await _call_gemini(user_message)
    elif provider == "groq":
        return await _call_groq(user_message)
    else:
        raise HTTPException(status_code=500, detail=f"Unknown AI provider: {provider}")


def _build_user_message(data: dict) -> str:
    lines = [
        f"File: {data['filename']}",
        f"Total rows: {data['rows']}",
        f"Columns: {', '.join(data['columns'])}",
        "",
        "## Numeric Statistics",
    ]
    for col, stats in data.get("stats", {}).items():
        lines.append(
            f"- {col}: sum={stats['sum']:,.2f}, mean={stats['mean']:,.2f}, "
            f"min={stats['min']:,.2f}, max={stats['max']:,.2f}"
        )

    lines.append("\n## Category Distributions")
    for col, counts in data.get("categorical", {}).items():
        dist = ", ".join(f"{k}: {v}" for k, v in counts.items())
        lines.append(f"- {col}: {dist}")

    lines.append("\n## Data Sample (first 200 rows)")
    lines.append(data.get("full_data_sample", ""))

    return "\n".join(lines)


async def _call_gemini(user_message: str) -> str:
    if not settings.gemini_api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not configured.")

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={settings.gemini_api_key}"
    )
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": SYSTEM_PROMPT + "\n\n" + user_message}
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 1024,
        },
    }

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(url, json=payload)

    if resp.status_code != 200:
        raise HTTPException(
            status_code=502, detail=f"Gemini API error: {resp.text[:300]}"
        )

    data = resp.json()
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError) as exc:
        raise HTTPException(status_code=502, detail=f"Unexpected Gemini response: {exc}")


async def _call_groq(user_message: str) -> str:
    if not settings.groq_api_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY is not configured.")

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.groq_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        "temperature": 0.4,
        "max_tokens": 1024,
    }

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(url, headers=headers, json=payload)

    if resp.status_code != 200:
        raise HTTPException(
            status_code=502, detail=f"Groq API error: {resp.text[:300]}"
        )

    data = resp.json()
    try:
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError) as exc:
        raise HTTPException(status_code=502, detail=f"Unexpected Groq response: {exc}")
