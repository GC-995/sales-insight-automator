from fastapi import APIRouter, UploadFile, File, Form, Depends, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.config import get_settings
from app.services.file_parser import parse_uploaded_file
from app.services.ai_service import generate_summary
from app.services.email_service import send_summary_email, validate_email

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)
settings = get_settings()


class AnalyseResponse(BaseModel):
    success: bool
    message: str
    filename: str
    rows_processed: int
    recipient: str
    summary_preview: str

    model_config = {"json_schema_extra": {
        "example": {
            "success": True,
            "message": "Summary generated and sent successfully.",
            "filename": "sales_q1_2026.csv",
            "rows_processed": 6,
            "recipient": "executive@company.com",
            "summary_preview": "Q1 2026 saw strong performance in Electronics..."
        }
    }}


class ErrorResponse(BaseModel):
    success: bool = False
    detail: str


@router.post(
    "/analyse",
    response_model=AnalyseResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Bad request (invalid file/email)"},
        413: {"model": ErrorResponse, "description": "File too large"},
        422: {"model": ErrorResponse, "description": "File could not be parsed"},
        429: {"model": ErrorResponse, "description": "Rate limit exceeded"},
        500: {"model": ErrorResponse, "description": "Server/AI/email error"},
        502: {"model": ErrorResponse, "description": "Upstream AI API error"},
    },
    summary="Analyse sales file and email summary",
    description="""
Upload a `.csv` or `.xlsx` sales data file along with a recipient email address.

The API will:
1. Parse and validate the file
2. Extract key statistics
3. Send the data to an LLM (Gemini or Groq) to generate an executive narrative
4. Email the formatted report to the recipient
5. Return a JSON response with a preview of the summary

**Rate limit:** 10 requests per minute per IP.
    """,
)
@limiter.limit(settings.rate_limit)
async def analyse(
    request: Request,
    file: UploadFile = File(..., description="Sales data file (.csv or .xlsx, max 10 MB)"),
    recipient_email: str = Form(..., description="Email address to deliver the summary to"),
):
    # Validate email first (fail fast)
    clean_email = validate_email(recipient_email)

    # Parse the file
    data_summary = await parse_uploaded_file(file)

    # Generate AI summary
    summary_text = await generate_summary(data_summary)

    # Send email
    await send_summary_email(clean_email, summary_text, data_summary["filename"])

    preview = summary_text[:300] + ("..." if len(summary_text) > 300 else "")

    return AnalyseResponse(
        success=True,
        message="Summary generated and sent successfully.",
        filename=data_summary["filename"],
        rows_processed=data_summary["rows"],
        recipient=clean_email,
        summary_preview=preview,
    )
