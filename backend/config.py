import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
CHROMA_DIR = BASE_DIR / "data" / "chroma_db"
MANIFEST_PATH = BASE_DIR / "data" / "documents_manifest.json"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
CHROMA_DIR.mkdir(parents=True, exist_ok=True)


class Config:
    AI_GATEWAY_URL = os.getenv("AI_GATEWAY_URL", "")
    AI_API_KEY = os.getenv("AI_API_KEY", "")
    AI_MODEL = os.getenv("AI_MODEL", "")
    FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))
    FLASK_DEBUG = os.getenv("FLASK_DEBUG", "true").lower() == "true"

    MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "25"))
    ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt"}

    @property
    def ai_configured(self) -> bool:
        return bool(self.AI_GATEWAY_URL and self.AI_API_KEY and self.AI_MODEL)
