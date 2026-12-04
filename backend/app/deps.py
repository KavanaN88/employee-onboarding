from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from .db import get_db
from . import models as m
from .security import read_token
oauth = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
def current_user(token: str = Depends(oauth), db: Session = Depends(get_db)) -> m.User:
    try: uid = int(read_token(token)["sub"])
    except Exception: raise HTTPException(401, "Invalid or expired session")
    u = db.get(m.User, uid)
    if not u or not u.active: raise HTTPException(401, "Account inactive")
    return u
def require(*roles):
    def dep(u: m.User = Depends(current_user)):
        if u.role not in roles: raise HTTPException(403, "Your role cannot access this resource")
        return u
    return dep
def audit(db, uid, action, detail=""):
    db.add(m.AuditLog(user_id=uid, action=action, detail=detail)); db.commit()
def notify(db, uid, title, body=""):
    db.add(m.Notification(user_id=uid, title=title, body=body)); db.commit()
