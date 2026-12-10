"""UniCare application configuration."""
import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.environ.get("UNICARE_DB_PATH", str(BASE_DIR / "unicare.db")))
UPLOAD_DIR = BASE_DIR / "uploads"
STATIC_DIR = BASE_DIR / "static"
SECRET_FILE = BASE_DIR / ".unicare_secret"

HOST = os.environ.get("UNICARE_HOST", "0.0.0.0")
PORT = int(os.environ.get("UNICARE_PORT", os.environ.get("PORT", "8501")))

SESSION_COOKIE_NAME = "unicare_session"
SESSION_TTL_HOURS = 72

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_UPLOAD_EXTS = {".pdf", ".png", ".jpg", ".jpeg", ".gif", ".txt", ".doc", ".docx", ".csv"}

TICKET_STATUSES = [
    "Open",
    "Assigned",
    "Acknowledged",
    "In Progress",
    "Additional Info Requested",
    "Resolved",
    "Closed",
]

TICKET_PRIORITIES = ["Low", "Medium", "High", "Urgent"]

ROLES = ("student", "staff", "admin")


def get_secret_key() -> bytes:
    """Return a persistent HMAC secret key for signing sessions."""
    env_key = os.environ.get("UNICARE_SECRET_KEY")
    if env_key:
        return env_key.encode("utf-8")
    if SECRET_FILE.exists():
        data = SECRET_FILE.read_text(encoding="utf-8").strip()
        if data:
            return data.encode("utf-8")
    generated = secrets.token_hex(32)
    SECRET_FILE.write_text(generated, encoding="utf-8")
    try:
        os.chmod(SECRET_FILE, 0o600)
    except OSError:
        pass
    return generated.encode("utf-8")
