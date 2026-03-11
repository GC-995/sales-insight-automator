import io
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, AsyncMock

# Patch settings before importing app to avoid requiring real env vars
import os
os.environ.setdefault("GEMINI_API_KEY", "test-key")
os.environ.setdefault("SMTP_USER", "test@test.com")
os.environ.setdefault("SMTP_PASSWORD", "password")

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_root():
    response = client.get("/")
    assert response.status_code == 200
    assert "Sales Insight Automator" in response.json()["service"]


def test_docs_available():
    response = client.get("/docs")
    assert response.status_code == 200


def test_openapi_schema():
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert schema["info"]["title"] == "Sales Insight Automator API"


def test_analyse_missing_fields():
    response = client.post("/api/v1/analyse")
    assert response.status_code == 422


def test_analyse_invalid_file_type():
    csv_content = b"col1,col2\n1,2"
    files = {"file": ("test.txt", io.BytesIO(csv_content), "text/plain")}
    data = {"recipient_email": "test@example.com"}
    response = client.post("/api/v1/analyse", files=files, data=data)
    assert response.status_code == 400


def test_analyse_invalid_email():
    csv_content = b"Date,Revenue\n2026-01-01,1000"
    files = {"file": ("test.csv", io.BytesIO(csv_content), "text/csv")}
    data = {"recipient_email": "not-an-email"}
    response = client.post("/api/v1/analyse", files=files, data=data)
    assert response.status_code == 400


@patch("app.routers.upload.generate_summary", new_callable=AsyncMock, return_value="Mock AI summary")
@patch("app.routers.upload.send_summary_email", new_callable=AsyncMock)
def test_analyse_success(mock_email, mock_ai):
    csv_content = b"Date,Product_Category,Region,Units_Sold,Unit_Price,Revenue,Status\n2026-01-05,Electronics,North,150,1200,180000,Shipped"
    files = {"file": ("sales.csv", io.BytesIO(csv_content), "text/csv")}
    data = {"recipient_email": "exec@company.com"}
    response = client.post("/api/v1/analyse", files=files, data=data)
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["recipient"] == "exec@company.com"
    assert body["rows_processed"] == 1
    mock_email.assert_called_once()
    mock_ai.assert_called_once()
