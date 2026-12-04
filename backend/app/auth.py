import secrets
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from .db import get_db
from . import models as m
from .security import hash_pw, check_pw, make_token
from .deps import current_user, audit
r = APIRouter(prefix="/api/auth", tags=["auth"])
class Activate(BaseModel): token: str; password: str = Field(min_length=8)
class Register(BaseModel): email: EmailStr; name: str = Field(min_length=2); password: str = Field(min_length=8); role: str = "employee"
@r.post("/login")
def login(f: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    u = db.query(m.User).filter_by(email=f.username.lower()).first()
    if not u or not check_pw(f.password, u.password_hash or ""): raise HTTPException(400, "Email or password is incorrect")
    if not u.active: raise HTTPException(403, "Activate your account first")
    audit(db, u.id, "login")
    return {"access_token": make_token(u.id, u.role), "token_type": "bearer", "user": me_dict(u)}
@r.post("/register")  # self-service registration is employee-only; managers/HR are created by HR
def register(b: Register, db: Session = Depends(get_db)):
    if db.query(m.User).filter_by(email=b.email.lower()).first(): raise HTTPException(409, "Email already registered")
    tok = secrets.token_urlsafe(16)
    u = m.User(email=b.email.lower(), name=b.name, password_hash=hash_pw(b.password), role="employee", active=False, activation_token=tok)
    db.add(u); db.commit()
    return {"message": "Registered. Activation link (mock email):", "activation_token": tok}
@r.post("/activate")
def activate(b: Activate, db: Session = Depends(get_db)):
    u = db.query(m.User).filter_by(activation_token=b.token).first()
    if not u: raise HTTPException(400, "Activation code is invalid")
    u.password_hash = hash_pw(b.password); u.active = True; u.activation_token = None; db.commit()
    return {"message": "Account activated. You can sign in."}
def me_dict(u):
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role, "employee_code": u.employee_code, "department_id": u.department_id}
@r.get("/me")
def me(u: m.User = Depends(current_user)): return me_dict(u)
