# 📊 Sales Insight Automator

> Upload a CSV or Excel sales file → get an AI-generated executive brief → receive it by email.

Built for Rabbitt AI as a quick-response prototype. Full-stack, containerised, and production-ready.

---

## Live URLs

| Service | URL |
|---------|-----|
| Frontend (Vercel) | `https://sales-insight.vercel.app` *(deploy and update)* |
| Backend API (Render) | `https://sales-insight-api.onrender.com` |
| Swagger / OpenAPI | `https://sales-insight-api.onrender.com/docs` |
| ReDoc | `https://sales-insight-api.onrender.com/redoc` |

---

## Architecture

```
┌─────────────────┐        ┌──────────────────────────────────────┐
│  React SPA      │──POST──▶  FastAPI Backend                     │
│  (Vite/Vercel)  │        │  /api/v1/analyse                     │
│                 │        │     │                                 │
│  • Drag & drop  │        │     ├─▶ file_parser  (pandas)        │
│  • Email input  │        │     ├─▶ ai_service   (Gemini/Groq)   │
│  • Live states  │        │     └─▶ email_service (SMTP)         │
└─────────────────┘        └──────────────────────────────────────┘
```

**Stack:**
- **Frontend:** React 18 + Vite (no framework, pure SPA)
- **Backend:** FastAPI + Uvicorn (Python 3.11)
- **AI:** Google Gemini 1.5 Flash (or Groq Llama3) — switchable via `AI_PROVIDER` env var
- **Email:** SMTP (Gmail App Password recommended)
- **Containerisation:** Docker multi-stage builds + docker-compose
- **CI/CD:** GitHub Actions (lint → test → Docker smoke test on PRs to main)

---

## Quick Start (docker-compose)

### 1. Clone the repo

```bash
git clone https://github.com/your-org/sales-insight-automator.git
cd sales-insight-automator
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your API keys and SMTP credentials
```

Minimum required values in `backend/.env`:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here

SMTP_USER=you@gmail.com
SMTP_PASSWORD=your_app_password   # Gmail App Password
```

### 3. Spin up the stack

```bash
docker-compose up --build
```

| Service | Local URL |
|---------|-----------|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |

### 4. Test with the sample file

Upload `sales_q1_2026.csv` (included in repo root) via the UI or curl:

```bash
curl -X POST http://localhost:8000/api/v1/analyse \
  -F "file=@sales_q1_2026.csv" \
  -F "recipient_email=your@email.com"
```

---

## Running Without Docker (Development)

**Backend:**

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in values
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
cp .env.example .env   # set VITE_API_URL if needed
npm run dev            # http://localhost:3000
```

---

## Running Tests

```bash
cd backend
pip install pytest httpx pytest-asyncio
pytest tests/ -v
```

---

## Security Architecture

### 1. Rate Limiting
All endpoints are rate-limited to **10 requests/minute per IP** using `slowapi` (backed by in-memory store; use Redis in production for multi-instance deployments).

### 2. Input Validation
- **File type**: Only `.csv`, `.xlsx`, `.xls` accepted (by extension + parse attempt)
- **File size**: Hard 10 MB cap enforced before parsing
- **Email**: Regex-validated before any processing begins
- Pydantic models enforce all request/response schemas

### 3. Security Headers (applied to every response)
| Header | Value |
|--------|-------|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `X-XSS-Protection` | `1; mode=block` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Permissions-Policy` | `geolocation=(), microphone=()` |

### 4. Container Security
- Backend runs as a **non-root user** (`appuser`, UID 1000)
- Multi-stage Docker builds — no build tools in final image
- `.env` files are gitignored; secrets are never baked into images

### 5. CORS
Currently allows all origins (`*`) for demo purposes. In production, restrict to your frontend domain:

```python
allow_origins=["https://sales-insight.vercel.app"]
```

### 6. No Data Persistence
Uploaded files are processed entirely in memory and never written to disk or stored.

---

## Deployment

### Backend → Render

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repo, set **Root Directory** to `backend/`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add all env vars from `.env.example` in Render's **Environment** tab

### Frontend → Vercel

1. Import the repo on [vercel.com](https://vercel.com)
2. Set **Root Directory** to `frontend/`
3. Add env var: `VITE_API_URL=https://your-render-service.onrender.com`
4. Deploy

---

## CI/CD Pipeline

GitHub Actions triggers on every **Pull Request to `main`** and runs:

| Step | Description |
|------|-------------|
| `backend-lint-test` | Ruff lint + pytest suite |
| `frontend-lint-build` | ESLint + Vite production build |
| `docker-build` | Build both images + smoke test the backend container |

See `.github/workflows/ci.yml` for full configuration.

---

## Project Structure

```
sales-insight-automator/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, middleware
│   │   ├── config.py            # Pydantic settings (env vars)
│   │   ├── routers/
│   │   │   └── upload.py        # POST /api/v1/analyse
│   │   ├── services/
│   │   │   ├── file_parser.py   # CSV/Excel → stats dict
│   │   │   ├── ai_service.py    # Gemini / Groq integration
│   │   │   └── email_service.py # SMTP HTML email delivery
│   │   └── middleware/
│   │       └── security.py      # Security response headers
│   ├── tests/
│   │   └── test_api.py
│   ├── requirements.txt
│   ├── Dockerfile               # Multi-stage, non-root
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Full SPA (single file)
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── Dockerfile               # Node build + nginx serve
│   ├── nginx.conf
│   └── .env.example
├── .github/
│   └── workflows/
│       └── ci.yml
├── docker-compose.yml
├── sales_q1_2026.csv            # Sample test data
└── README.md
```

---

## .env Reference

```env
# backend/.env

AI_PROVIDER=gemini           # "gemini" or "groq"
GEMINI_API_KEY=...
GROQ_API_KEY=...             # optional if using Groq

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASSWORD=...            # Gmail App Password

MAX_FILE_SIZE_MB=10
RATE_LIMIT=10/minute
```
