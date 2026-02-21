from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql+psycopg2://lexis_admin:lexis_secure_2024@localhost:5432/lexis_db"

    # JWT
    secret_key: str = "lexis-jwt-secret-change-in-production-32chars!!"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080  # 7 days

    # Ollama
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2:3b"
    ollama_temperature: float = 0.15

    # Gemini fallback
    gemini_api_key: str = ""

    # Embeddings
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embedding_dim: int = 384

    # Upload
    upload_dir: str = "/root/projects/lexis/backend/uploads"
    max_upload_size_mb: int = 100

    # App
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    debug: bool = False

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
