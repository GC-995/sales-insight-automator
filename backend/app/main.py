from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.routers import upload
from app.middleware.security import SecurityHeadersMiddleware

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Sales Insight Automator API",
    description="""
## Sales Insight Automator

Upload a CSV or Excel file containing sales data and receive an AI-generated
executive summary directly to your inbox.

### Features
- **File Upload**: Accepts `.csv` and `.xlsx` files up to 10MB
- **AI Analysis**: Powered by Google Gemini for intelligent narrative generation  
- **Email Delivery**: Sends polished HTML summaries via SMTP
- **Rate Limited**: 10 requests per minute per IP to prevent abuse
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Tighten in production to specific frontend domain
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Security headers
app.add_middleware(SecurityHeadersMiddleware)

# Routers
app.include_router(upload.router, prefix="/api/v1", tags=["Analysis"])


@app.get("/", tags=["Health"])
async def root():
    """Health check endpoint."""
    return {"status": "ok", "service": "Sales Insight Automator", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
async def health():
    """Detailed health check."""
    return {"status": "healthy"}
