import io, re, csv, secrets
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session
from .db import get_db
from . import models as m
from .deps import current_user, require, audit
r = APIRouter(prefix="/api", tags=["hr"])
SKILLS = ["Java", "Spring Boot", "SQL", "PostgreSQL", "Docker", "Git", "REST", "Python", "React", "TypeScript", "Kubernetes", "AWS", "Testing"]
ROLES = {"BACKEND": ("Backend Developer", ["Java", "Spring Boot", "SQL", "PostgreSQL", "Docker", "Git", "REST"]),
         "FRONT": ("Frontend Developer", ["React", "TypeScript", "Git", "REST", "Testing"]), "DEVOPS": ("DevOps Engineer", ["Docker", "Kubernetes", "AWS", "Git", "Python"])}
def extract_text(name: str, data: bytes) -> str:
    if name.lower().endswith(".pdf"):
        from pypdf import PdfReader; return "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages)
    if name.lower().endswith(".docx"):
        import docx; return "\n".join(p.text for p in docx.Document(io.BytesIO(data)).paragraphs)
    raise HTTPException(400, "Upload a PDF or DOCX resume")
def parse(text: str):
    low = text.lower(); lines = [l.strip() for l in text.splitlines() if l.strip()]
    return {"skills": [s for s in SKILLS if s.lower() in low],
            "education": [l for l in lines if re.search(r"b\.?tech|b\.?e\b|m\.?tech|bachelor|master|university|college", l, re.I)][:4],
            "experience": [l for l in lines if re.search(r"\b(intern|engineer|developer|analyst)\b|\d+\+? years", l, re.I)][:5],
            "projects": [l for l in lines if re.search(r"project", l, re.I)][:5], "certifications": [l for l in lines if re.search(r"certif", l, re.I)][:4]}
def recommend(skills):  # explainable: job skills matched / missing. Uses skills only, never personal attributes.
    out = []
    for code, (title, req) in ROLES.items():
        have = [s for s in req if s in skills]; out.append({"role": title, "department_code": code, "match": round(100 * len(have) / len(req)),
            "matched": have, "gaps": [s for s in req if s not in skills], "why": f"Matches {len(have)} of {len(req)} required skills found in the resume."})
    return sorted(out, key=lambda x: -x["match"])
@r.post("/recruitment/candidates")
async def upload(name: str = Form(...), email: str = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db), u=Depends(require("hr"))):
    text = extract_text(file.filename or "", await file.read()); p = parse(text)
    c = m.Candidate(name=name, email=email, resume_text=text[:20000], parsed=p, recommendations=recommend(p["skills"])); db.add(c); db.commit()
    audit(db, u.id, "resume_uploaded", f"candidate={c.id}"); return {"id": c.id}
class Notes(BaseModel): notes: str
@r.post("/recruitment/candidates/{cid}/interview")
def interview(cid: int, b: Notes, db: Session = Depends(get_db), u=Depends(require("hr"))):
    c = db.get(m.Candidate, cid); c.interview_notes = b.notes
    found = [s for s in SKILLS if s.lower() in b.notes.lower()]; c.parsed = {**c.parsed, "interview_skills": found}; c.recommendations = recommend(set(c.parsed["skills"]) | set(found)); db.commit()
    return {"interview_skills": found}
@r.get("/recruitment/candidates")
def candidates(db: Session = Depends(get_db), u=Depends(require("hr"))):
    return [{"id": c.id, "name": c.name, "email": c.email, "status": c.status, "parsed": c.parsed, "recommendations": c.recommendations} for c in db.query(m.Candidate).order_by(m.Candidate.id.desc())]
@r.post("/recruitment/candidates/{cid}/approve")
def approve(cid: int, department_code: str, db: Session = Depends(get_db), u=Depends(require("hr"))):
    c = db.get(m.Candidate, cid); d = db.query(m.Department).filter_by(code=department_code).first()
    if not c or not d or c.status == "approved": raise HTTPException(400, "Candidate or department invalid, or already approved")
    code = f"EMP-{1000 + db.query(func.count(m.User.id)).scalar()}"; tok = secrets.token_urlsafe(16)
    emp = m.User(email=c.email.lower(), name=c.name, role="employee", active=False, activation_token=tok, employee_code=code, department_id=d.id, joined_on=date.today())
    c.status = "approved"; c.approved_by = u.id; db.add(emp); db.commit()
    for i, t in enumerate(["Orientation session", "Meet your team", "Set up laptop & repo access", "Run Project Shadow tutorial"]): db.add(m.OnboardingTask(user_id=emp.id, title=t, day=f"Day {i//2+1}"))
    db.commit(); audit(db, u.id, "candidate_approved", f"candidate={cid} employee={code}")
    return {"employee_code": code, "activation_token": tok, "note": "Human-approved. Activation link is mocked; wire email in production."}
class OrgFeedbackIn(BaseModel): topic: str; text: str
@r.post("/org/feedback")
def org_feedback(b: OrgFeedbackIn, db: Session = Depends(get_db), u=Depends(current_user)):
    db.add(m.Feedback(user_id=u.id, topic=b.topic, text=b.text)); db.commit(); return {"ok": True}

@r.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    return [{"id": d.id, "code": d.code, "name": d.name, "description": d.description}
            for d in db.query(m.Department).order_by(m.Department.name)]

@r.get("/org/issues")
def issues(db: Session = Depends(get_db), u=Depends(require("hr"))):
    return [{"id": i.id, "title": i.title, "evidence": i.evidence, "severity": i.severity, "process": i.process, "status": i.status, "reviewer_id": i.reviewer_id} for i in db.query(m.OrgIssue)]
class IssueUpd(BaseModel): status: str | None = None; reviewer_id: int | None = None
@r.patch("/org/issues/{iid}")
def upd_issue(iid: int, b: IssueUpd, db: Session = Depends(get_db), u=Depends(require("hr"))):
    i = db.get(m.OrgIssue, iid)
    if b.status in ("open", "in_review", "approved", "resolved"): i.status = b.status
    if b.reviewer_id: i.reviewer_id = b.reviewer_id
    db.commit(); audit(db, u.id, "org_issue_update", f"issue={iid}"); return {"ok": True}  # documents are never edited automatically
@r.post("/org/analyse")
def analyse(db: Session = Depends(get_db), u=Depends(require("hr"))):
    """Heuristic scan: repeated assistant questions + feedback themes become findings for human review."""
    qs = [x.text.lower() for x in db.query(m.ChatMessage).filter_by(role="user")]; new = 0
    for topic in {w for q in qs for w in re.findall(r"[a-z]{5,}", q)}:
        n = sum(topic in q for q in qs)
        if n >= 3 and not db.query(m.OrgIssue).filter(m.OrgIssue.title.like(f"%{topic}%")).first():
            db.add(m.OrgIssue(title=f"Repeated question about “{topic}”", evidence=f"Asked {n} times in the assistant", severity="medium", process="Onboarding")); new += 1
    db.commit(); return {"new_findings": new}
def stats(db):
    return {"candidates": db.query(m.Candidate).count(), "approved": db.query(m.Candidate).filter_by(status="approved").count(), "employees": db.query(m.User).filter_by(role="employee").count(),
            "open_issues": db.query(m.OrgIssue).filter(m.OrgIssue.status != "resolved").count(), "tasks_done": db.query(m.WorkTask).filter_by(status="done").count(),
            "tasks_blocked": db.query(m.WorkTask).filter_by(status="blocked").count(), "sim_attempts": db.query(m.SimulationAttempt).count()}
@r.get("/analytics")
def analytics(db: Session = Depends(get_db), u=Depends(current_user)):
    s = stats(db)
    if u.role == "employee":
        ob = db.query(m.OnboardingTask).filter_by(user_id=u.id).all()
        return {"onboarding_pct": round(100 * sum(t.done for t in ob) / len(ob)) if ob else 0, "my_attempts": db.query(m.SimulationAttempt).filter_by(user_id=u.id).count(),
                "my_open_tasks": db.query(m.WorkTask).filter(m.WorkTask.assignee_id == u.id, m.WorkTask.status != "done").count()}
    if u.role == "manager": return {k: s[k] for k in ("tasks_done", "tasks_blocked", "sim_attempts")}
    return s
@r.get("/reports/{kind}")
def export(kind: str, fmt: str = "csv", db: Session = Depends(get_db), u=Depends(require("manager", "hr"))):
    s = analytics(db, u); rows = [["metric", "value"]] + [[k, v] for k, v in s.items()]
    if fmt == "csv":
        b = io.StringIO(); csv.writer(b).writerows(rows); return Response(b.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=report.csv"})
    from reportlab.lib.pagesizes import A4; from reportlab.pdfgen import canvas
    buf = io.BytesIO(); c = canvas.Canvas(buf, pagesize=A4); c.setFont("Helvetica-Bold", 16); c.drawString(50, 800, "Readiness Lab report (demo data)"); c.setFont("Helvetica", 12)
    for i, (k, v) in enumerate(rows[1:]): c.drawString(50, 770 - i * 20, f"{k}: {v}")
    c.save(); return Response(buf.getvalue(), media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=report.pdf"})
