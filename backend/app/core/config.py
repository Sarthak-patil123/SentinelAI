from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "SentinelAI"
    DEBUG: bool = True
    DATABASE_URL: str = "sqlite+aiosqlite:///./sentinel.db"
    
    GEMINI_API_KEY: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    
    MAX_STEPS_PER_SCENARIO: int = 8
    DEFAULT_EVAL_TIMEOUT_SECONDS: int = 60

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
