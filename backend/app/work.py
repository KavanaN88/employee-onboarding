import re
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from .db import get_db
from . import models as m
from .deps import current_user, require, notify
r = APIRouter(prefix="/api", tags=["work"])
class TaskIn(BaseModel): title: str; assignee_id: int; priority: str = "medium"; due: date | None = None
class TaskUpd(BaseModel): status: str | None = None; blocker: str | None = None
class ReportIn(BaseModel): text: str
class FeedbackIn(BaseModel): topic: str; text: str
def td(t): return {"id": t.id, "title": t.title, "assignee_id": t.assignee_id, "priority": t.priority, "status": t.status, "due": t.due.isoformat() if t.due else None, "blocker": t.blocker}
@r.get("/tasks")
def tasks(db: Session = Depends(get_db), u=Depends(current_user)):
    q = db.query(m.WorkTask)
    if u.role == "employee": q = q.filter_by(assignee_id=u.id)
    elif u.role == "manager": q = q.filter(m.WorkTask.assignee_id.in_([x.id for x in db.query(m.User).filter_by(manager_id=u.id)] + [u.id]))
    return [td(t) for t in q.order_by(m.WorkTask.due)]
@r.post("/tasks")
def create_task(b: TaskIn, db: Session = Depends(get_db), u=Depends(require("manager", "hr"))):
    t = m.WorkTask(title=b.title, assignee_id=b.assignee_id, assigner_id=u.id, priority=b.priority, due=b.due); db.add(t); db.commit()
    notify(db, b.assignee_id, "New task assigned", b.title); return td(t)
@r.patch("/tasks/{tid}")
def upd_task(tid: int, b: TaskUpd, db: Session = Depends(get_db), u=Depends(current_user)):
    t = db.get(m.WorkTask, tid)
    if not t or (u.role == "employee" and t.assignee_id != u.id): raise HTTPException(404, "Task not found")
    if b.status in ("todo", "in_progress", "blocked", "done"): t.status = b.status
    if b.blocker: t.blocker = b.blocker; t.status = "blocked"; notify(db, t.assigner_id or u.manager_id, "Blocker reported", f"{u.name}: {b.blocker}")
    db.commit(); return td(t)
BLOCK = re.compile(r"(blocked|stuck|waiting (on|for)|can.?t access|no access|pending approval)", re.I)
LOAD = re.compile(r"(too (much|many)|overloaded|overwhelm|behind|no time|working late)", re.I)
@r.post("/reports")
def report(b: ReportIn, db: Session = Depends(get_db), u=Depends(require("employee", "manager"))):
    sents = [s.strip() for s in re.split(r"[.\n;]+", b.text) if s.strip()]
    s = {"completed": [x for x in sents if not BLOCK.search(x) and not LOAD.search(x)], "blockers": [x for x in sents if BLOCK.search(x)], "workload_flag": bool(LOAD.search(b.text)),
         "method": "rule-based summary (swap in an LLM in work.py)"}
    db.add(m.DailyReport(user_id=u.id, raw_text=b.text, summary=s)); db.commit()
    if u.manager_id and (s["blockers"] or s["workload_flag"]): notify(db, u.manager_id, "Support needed" if s["workload_flag"] else "Blocker in daily report", f"{u.name}: " + "; ".join(s["blockers"]) )
    return s
@r.get("/reports")
def reports(db: Session = Depends(get_db), u=Depends(current_user)):
    q = db.query(m.DailyReport, m.User).join(m.User, m.User.id == m.DailyReport.user_id)
    q = q.filter(m.User.id == u.id) if u.role == "employee" else q.filter(m.User.manager_id == u.id) if u.role == "manager" else q
    return [{"user": x.name, "at": d.created_at.isoformat(), "summary": d.summary} for d, x in q.order_by(m.DailyReport.created_at.desc()).limit(30)]
@r.get("/team")
def team(db: Session = Depends(get_db), u=Depends(require("manager", "hr"))):
    q = db.query(m.User).filter_by(role="employee", active=True)
    if u.role == "manager": q = q.filter_by(manager_id=u.id)
    return [{"id": x.id, "name": x.name, "employee_code": x.employee_code} for x in q]
@r.get("/notifications")
def notes(db: Session = Depends(get_db), u=Depends(current_user)):
    return [{"id": n.id, "title": n.title, "body": n.body, "read": n.read, "at": n.created_at.isoformat()} for n in db.query(m.Notification).filter_by(user_id=u.id).order_by(m.Notification.created_at.desc()).limit(50)]
@r.post("/notifications/{nid}/read")
def read(nid: int, db: Session = Depends(get_db), u=Depends(current_user)):
    n = db.get(m.Notification, nid)
    if n and n.user_id == u.id: n.read = True; db.commit()
    return {"ok": True}
@r.post("/feedback")
def feedback(b: FeedbackIn, db: Session = Depends(get_db), u=Depends(current_user)):
    db.add(m.Feedback(user_id=u.id, topic=b.topic, text=b.text)); db.commit(); return {"ok": True}
@r.get("/onboarding")
def onboarding(db: Session = Depends(get_db), u=Depends(current_user)):
    ts = db.query(m.OnboardingTask).filter_by(user_id=u.id).all()
    return {"employee_code": u.employee_code, "tasks": [{"id": t.id, "title": t.title, "day": t.day, "done": t.done} for t in ts]}
@r.post("/onboarding/{tid}/toggle")
def toggle(tid: int, db: Session = Depends(get_db), u=Depends(current_user)):
    t = db.get(m.OnboardingTask, tid)
    if not t or t.user_id != u.id: raise HTTPException(404, "Task not found")
    t.done = not t.done; db.commit(); return {"done": t.done}
