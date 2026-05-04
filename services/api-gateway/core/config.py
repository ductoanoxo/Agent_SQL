"""API Gateway configuration."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    NL2SQL_SERVICE_URL: str = "http://localhost:8002"
    QUERY_SERVICE_URL: str = "http://localhost:8001"
    SERVICE_PORT: int = 8000
    SERVICE_HOST: str = "0.0.0.0"
    DEBUG: bool = False
    HISTORY_FILE: str = "query_history.json"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
