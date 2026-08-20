import os
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # API Settings
    AI_HOST: str = "0.0.0.0"
    AI_PORT: int = 8000
    
    # Paths
    CHROMA_PATH: str = "data/chroma"
    CHUNK_FILE: str = "data/structured/sample_pdf_chunks.json"
    EMBEDDING_FILE: Optional[str] = None
    DOCUMENT_ROOT: Optional[str] = None
    

    
    # Ollama Configuration
    OLLAMA_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "gemma3:4b"
    
    # Logging
    LOG_LEVEL: str = "INFO"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
