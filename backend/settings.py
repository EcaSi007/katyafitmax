import os
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseModel):
    # OpenAI
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o")

    # DB
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")

    # CORS / uploads
    ALLOWED_ORIGINS: str = os.getenv("ALLOWED_ORIGINS", "*")
    SAVE_UPLOADS: bool = os.getenv("SAVE_UPLOADS", "false").lower() == "true"

settings = Settings()
