from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy.orm import Session
from ..db import get_db
from .. import models as m
from ..deps import require

r = APIRouter(prefix="/api", tags=["jobs"])


class JobIn(BaseModel):
    title: str
    department: str
    description: str
    skills: List[str] = []
    experience: str = ""
    employment_type: str = "Full-time"
    location: str = ""
    is_active: bool = True


class JobPatch(BaseModel):
    is_active: Optional[bool] = None
    title: Optional[str] = None


@r.get("/jobs")
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.query(m.JobOpening).filter_by(is_active=True).order_by(m.JobOpening.id).all()
    return [
        {"id": j.id, "title": j.title, "department": j.department,
         "description": j.description, "skills": j.skills or [],
         "experience": j.experience, "employment_type": j.employment_type,
         "location": j.location}
        for j in jobs
    ]


@r.post("/jobs", status_code=201)
def create_job(b: JobIn, db: Session = Depends(get_db), u=Depends(require("hr"))):
    job = m.JobOpening(**b.model_dump())
    db.add(job)
    db.commit()
    return {"id": job.id}


@r.patch("/jobs/{jid}")
def update_job(jid: int, b: JobPatch, db: Session = Depends(get_db), u=Depends(require("hr"))):
    job = db.get(m.JobOpening, jid)
    if not job:
        raise HTTPException(404, "Job not found")
    if b.is_active is not None:
        job.is_active = b.is_active
    if b.title is not None:
        job.title = b.title
    db.commit()
    return {"ok": True}
