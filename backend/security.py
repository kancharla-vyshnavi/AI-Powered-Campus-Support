"""Security utilities: password hashing, signed session tokens, validation."""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

from .config import ALLOWED_UPLOAD_EXTS, SESSION_TTL_HOURS, get_secret_key

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
PBKDF2_ITERATIONS = 120_000


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def hash_password(password: str) -> str:
    """Hash a password with PBKDF2-HMAC-SHA256 and a random 16-byte salt."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored PBKDF2 hash in constant time."""
    if not password or not stored_hash:
        return False
    parts = stored_hash.split("$")
    if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
        return False
    try:
        iterations = int(parts[1])
        salt = parts[2]
        expected_hex = parts[3]
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        iterations,
    )
    return hmac.compare_digest(dk.hex(), expected_hex)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_signed_token(user_id: int, role: str) -> Tuple[str, str]:
    """Create an HMAC-signed session token and its UTC expiration ISO string."""
    expires_dt = datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS)
    payload = {
        "uid": user_id,
        "role": role,
        "nonce": secrets.token_hex(16),
        "exp": int(expires_dt.timestamp()),
    }
    payload_b64 = base64.urlsafe_b64encode(
        json.dumps(payload, separators=(",", ":")).encode("utf-8")
    ).decode("ascii").rstrip("=")
    sig = hmac.new(get_secret_key(), payload_b64.encode("ascii"), hashlib.sha256).hexdigest()
    token = f"{payload_b64}.{sig}"
    return token, expires_dt.strftime("%Y-%m-%d %H:%M:%S")


def verify_signed_token(token: str) -> Optional[dict]:
    """Verify HMAC signature and expiration of a session token."""
    if not token or "." not in token:
        return None
    parts = token.split(".", 1)
    if len(parts) != 2:
        return None
    payload_b64, sig = parts
    expected_sig = hmac.new(
        get_secret_key(), payload_b64.encode("ascii"), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        return None
    padded = payload_b64 + "=" * (-len(payload_b64) % 4)
    try:
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
    except Exception:
        return None
    if int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
        return None
    return payload


def is_valid_email(email: str) -> bool:
    return bool(email and len(email) <= 180 and EMAIL_RE.match(email.strip()))


def validate_password_strength(password: str) -> Optional[str]:
    if not password or len(password) < 6:
        return "Password must be at least 6 characters long."
    if len(password) > 128:
        return "Password is too long."
    return None


def sanitize_filename(filename: str) -> Tuple[str, str]:
    """Validate and sanitize an uploaded filename, returning (safe_original, ext)."""
    base = os.path.basename(filename or "attachment").strip()
    base = re.sub(r"[^A-Za-z0-9._\- ]+", "_", base)
    if not base or base.startswith("."):
        base = "attachment.txt"
    _, ext = os.path.splitext(base)
    ext_lower = ext.lower()
    if ext_lower not in ALLOWED_UPLOAD_EXTS:
        raise ValueError(
            f"Unsupported file type '{ext_lower or 'none'}'. Allowed: {', '.join(sorted(ALLOWED_UPLOAD_EXTS))}"
        )
    return base[:120], ext_lower


def make_initials(full_name: str) -> str:
    words = [w for w in (full_name or "U").strip().split() if w]
    if len(words) >= 2:
        return (words[0][0] + words[-1][0]).upper()
    return words[0][:2].upper() if words else "UC"
