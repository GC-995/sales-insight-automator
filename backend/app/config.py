from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # AI
    gemini_api_key: str = ""
    groq_api_key: str = ""
    ai_provider: str = "gemini"  # "gemini" or "groq"

    # Email (SMTP)
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_name: str = "Sales Insight Automator"

    # Security
    api_key_header: str = "X-API-Key"
    api_keys: str = ""  # comma-separated list of valid API keys

    # App
    max_file_size_mb: int = 10
    rate_limit: str = "10/minute"

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()
