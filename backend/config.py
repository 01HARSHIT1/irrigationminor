"""Application configuration."""
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./irrigation.db")
API_PREFIX = os.getenv("API_PREFIX", "/api")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
DEBUG = os.getenv("DEBUG", "true").lower() == "true"


class Settings:
    DATABASE_URL = DATABASE_URL
    API_PREFIX = API_PREFIX
    CORS_ORIGINS = CORS_ORIGINS
    DEBUG = DEBUG


settings = Settings()
