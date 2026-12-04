from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from ..db import get_db
from .. import models as m

r = APIRouter(prefix="/api", tags=["contact"])


class ContactIn(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str


@r.post("/contact", status_code=201)
def submit_contact(b: ContactIn, db: Session = Depends(get_db)):
    if not b.name.strip() or not b.message.strip():
        raise HTTPException(422, "Name and message are required")
    db.add(m.ContactMessage(
        name=b.name.strip(), email=b.email.lower(),
        subject=b.subject.strip(), message=b.message.strip()
    ))
    db.commit()
    return {"ok": True, "message": "Thank you for contacting us."}
