from datetime import datetime, timedelta
import bcrypt
from jose import jwt
from .config import settings
def hash_pw(p: str) -> str: return bcrypt.hashpw(p.encode(), bcrypt.gensalt(rounds=4)).decode()
def check_pw(p: str, h: str) -> bool: return bool(h) and bcrypt.checkpw(p.encode(), h.encode())
def make_token(uid: int, role: str) -> str:
    return jwt.encode({"sub": str(uid), "role": role, "exp": datetime.utcnow() + timedelta(minutes=settings.token_minutes)}, settings.secret_key, "HS256")
def read_token(t: str) -> dict: return jwt.decode(t, settings.secret_key, ["HS256"])
