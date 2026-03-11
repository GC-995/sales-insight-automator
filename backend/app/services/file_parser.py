import io
import pandas as pd
from fastapi import UploadFile, HTTPException


ALLOWED_CONTENT_TYPES = {
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",  # Some browsers send this for CSV
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


async def parse_uploaded_file(file: UploadFile) -> dict:
    """
    Reads an uploaded CSV or Excel file and returns a structured summary dict.
    Raises HTTPException on invalid file type, size, or parse error.
    """
    # Validate extension
    filename = file.filename or ""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ("csv", "xlsx", "xls"):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '.{ext}'. Only .csv, .xlsx, and .xls are accepted.",
        )

    # Read raw bytes with size guard
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum allowed size is 10 MB.",
        )

    # Parse
    try:
        if ext == "csv":
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Could not parse file: {str(exc)}",
        )

    if df.empty:
        raise HTTPException(status_code=422, detail="The uploaded file contains no data.")

    return _build_summary(df, filename)


def _build_summary(df: pd.DataFrame, filename: str) -> dict:
    """Extracts key statistics and a preview from the dataframe."""
    summary = {
        "filename": filename,
        "rows": len(df),
        "columns": list(df.columns),
        "preview": df.head(10).to_csv(index=False),
        "stats": {},
    }

    # Numeric column stats
    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    for col in numeric_cols:
        summary["stats"][col] = {
            "sum": float(df[col].sum()),
            "mean": float(df[col].mean()),
            "min": float(df[col].min()),
            "max": float(df[col].max()),
        }

    # Categorical distributions (top 5 per col)
    cat_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
    summary["categorical"] = {}
    for col in cat_cols[:5]:  # limit to avoid huge payloads
        summary["categorical"][col] = df[col].value_counts().head(5).to_dict()

    # Full CSV as string for AI (capped at 200 rows to stay within token limits)
    summary["full_data_sample"] = df.head(200).to_csv(index=False)

    return summary
