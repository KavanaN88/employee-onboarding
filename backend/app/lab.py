import re
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from .db import get_db
from . import models as m
from .deps import current_user, require, audit, notify
from .sandbox import run_python
r = APIRouter(prefix="/api", tags=["lab"])
# automated tests per scenario: (label, check(fix_text)), plus skill deltas awarded only when tests pass
CHECKS = {
 "db-conn": {"tests": [("Uses PostgreSQL port 5432", lambda f: "5432" in f), ("Uses service host, not localhost", lambda f: "localhost" not in f and "postgres" in f),
             ("No inline secrets", lambda f: "password=" not in f.lower())], "skills": {"Docker": 8, "SQL": 2, "API debugging": 3}, "keys": ["port", "host", "network", "container", "log", "refused"]},
 "env-var": {"tests": [("Defines SPRING_DATASOURCE_URL", lambda f: "SPRING_DATASOURCE_URL" in f), ("Points at service name", lambda f: "postgres:5432" in f and "localhost" not in f),
             ("No inline secrets", lambda f: not re.search(r"password\s*=\s*\w+", f, re.I) or "${" in f)], "skills": {"Docker": 10}, "keys": ["env", "variable", "docker", "compose", "service"]},
}
class Attempt(BaseModel): fix: str; explanation: str = ""; hints_used: int = 0
class Run(BaseModel): code: str
@r.get("/simulations")
def sims(db: Session = Depends(get_db), u=Depends(current_user)):
    return [{"id": s.id, "slug": s.slug, "title": s.title, "difficulty": s.difficulty} for s in db.query(m.Simulation)]
@r.get("/simulations/{sid}")
def sim(sid: int, db: Session = Depends(get_db), u=Depends(current_user)):
    s = db.get(m.Simulation, sid)
    if not s: raise HTTPException(404, "Simulation not found")
    return {"id": s.id, "title": s.title, "difficulty": s.difficulty, "incident": s.incident, "logs": s.logs, "files": s.files, "hint_count": len(s.hints)}
@r.get("/simulations/{sid}/hint/{n}")
def hint(sid: int, n: int, db: Session = Depends(get_db), u=Depends(current_user)):
    s = db.get(m.Simulation, sid)
    if not s or n >= len(s.hints): raise HTTPException(404, "No more hints")
    return {"hint": s.hints[n]}
@r.post("/simulations/{sid}/attempt")
def attempt(sid: int, b: Attempt, db: Session = Depends(get_db), u=Depends(current_user)):
    s = db.get(m.Simulation, sid); c = CHECKS.get(s.slug) if s else None
    if not c: raise HTTPException(404, "Simulation not found")
    results = [(label, bool(fn(b.fix))) for label, fn in c["tests"]]; passed = sum(ok for _, ok in results); total = len(results)
    words = len(b.explanation.split()); hits = sum(k in b.explanation.lower() for k in c["keys"]); correct = round(100 * passed / total)
    safe = 0 if "password=" in b.fix.lower() else 100
    scores = {"Problem identification": min(100, 30 + hits * 25), "Investigation": max(20, correct - 15 * b.hints_used), "Solution correctness": correct,
              "Technical understanding": min(100, hits * 30 + 10), "Safety": safe, "Explanation quality": min(100, words * 4)}
    good = [k for k, v in scores.items() if v >= 70]; weak = [k for k, v in scores.items() if v < 70]
    fb = {"tests": [{"name": l, "passed": ok} for l, ok in results], "did_well": good, "improve": weak,
          "summary": "All tests pass." if passed == total else f"{passed}/{total} tests pass. Re-read the logs and compare each value with the running service.",
          "practise": [k for k, v in c["skills"].items()] if passed < total else []}
    db.add(m.SimulationAttempt(user_id=u.id, simulation_id=sid, fix=b.fix, explanation=b.explanation, hints_used=b.hints_used, scores=scores, feedback=fb)); db.commit()
    if passed == total:  # Digital Twin changes only from passed, test-backed evidence
        for skill, d in c["skills"].items(): add_evidence(db, u.id, skill, d, f"Simulation: {s.title}", f"{passed}/{total} automated tests passed")
    audit(db, u.id, "simulation_attempt", f"sim={sid} passed={passed}/{total}")
    return {"scores": scores, "feedback": fb, "twin_updated": passed == total}
def add_evidence(db, uid, skill, delta, source, note):
    p = db.query(m.SkillProfile).filter_by(user_id=uid, skill=skill).first()
    if not p: p = m.SkillProfile(user_id=uid, skill=skill, level=0); db.add(p)
    p.level = min(100, (p.level or 0) + delta); p.evaluated = True; p.is_demo = False
    db.add(m.SkillEvidence(user_id=uid, skill=skill, delta=delta, source=source, note=note)); db.commit()
@r.post("/sandbox/run")
def sandbox(b: Run, u=Depends(current_user)): return run_python(b.code)
def twin_of(db, uid):
    ps = db.query(m.SkillProfile).filter_by(user_id=uid).all()
    ev = db.query(m.SkillEvidence).filter_by(user_id=uid).order_by(m.SkillEvidence.created_at.desc()).limit(20).all()
    return {"skills": [{"skill": p.skill, "level": p.level, "evaluated": p.evaluated, "demo": p.is_demo} for p in ps],
            "evidence": [{"skill": e.skill, "delta": e.delta, "source": e.source, "note": e.note, "at": e.created_at.isoformat()} for e in ev],
            "note": "Levels reflect recorded task evidence; they are not validated predictions of job performance."}
@r.get("/twin/me")
def my_twin(db: Session = Depends(get_db), u=Depends(current_user)): return twin_of(db, u.id)
@r.get("/twin/{uid}")
def twin(uid: int, db: Session = Depends(get_db), u=Depends(require("manager", "hr"))):
    t = db.get(m.User, uid)
    if not t or (u.role == "manager" and t.manager_id != u.id): raise HTTPException(403, "Not on your team")
    return twin_of(db, uid)
@r.get("/training/recommendations")
def recs(db: Session = Depends(get_db), u=Depends(current_user)):
    gaps = [p.skill for p in db.query(m.SkillProfile).filter_by(user_id=u.id) if p.evaluated and p.level < 60]
    mods = db.query(m.TrainingModule).filter(m.TrainingModule.skill.in_(gaps or [""])).all()
    return {"gaps": gaps, "modules": [{"id": x.id, "skill": x.skill, "title": x.title, "description": x.description, "kind": x.kind} for x in mods]}
@r.get("/training/mine")
def mine(db: Session = Depends(get_db), u=Depends(current_user)):
    rows = db.query(m.EmployeeTraining, m.TrainingModule).join(m.TrainingModule, m.TrainingModule.id == m.EmployeeTraining.module_id).filter(m.EmployeeTraining.user_id == u.id).all()
    return [{"id": t.id, "title": mod.title, "skill": mod.skill, "status": t.status} for t, mod in rows]
class Assign(BaseModel): user_id: int; module_id: int
@r.post("/training/assign")
def assign(b: Assign, db: Session = Depends(get_db), u=Depends(require("manager", "hr"))):
    db.add(m.EmployeeTraining(user_id=b.user_id, module_id=b.module_id, assigned_by=u.id)); db.commit()
    notify(db, b.user_id, "New training assigned", "Check Skills Development."); return {"ok": True}
@r.patch("/training/{tid}")
def progress(tid: int, status: str, db: Session = Depends(get_db), u=Depends(current_user)):
    t = db.get(m.EmployeeTraining, tid)
    if not t or t.user_id != u.id or status not in ("assigned", "in_progress", "done"): raise HTTPException(400, "Invalid update")
    t.status = status; db.commit(); return {"ok": True}  # skill level changes only after a passed follow-up simulation

SHADOW_CHALLENGES = [
    {
        "id": 1,
        "title": "Fix the Bug",
        "difficulty": "easy",
        "description": "A Python function has an off-by-one error. Find and fix it.",
        "instructions": "The function below is supposed to return the last element of a list, but it crashes. Fix the index error.",
        "starter_code": "def get_last(items):\n    return items[len(items)]\n\nprint(get_last([1, 2, 3]))",
        "hints": [
            "List indices in Python are zero-based.",
            "The last valid index of a list is len(items) - 1.",
            "You can also use negative indexing: items[-1]"
        ],
        "tests": [
            {"description": "Returns correct last element", "check": "output_contains", "value": "3"},
            {"description": "No IndexError in output", "check": "output_not_contains", "value": "IndexError"}
        ],
        "simulation_id": 1
    },
    {
        "id": 2,
        "title": "Add an API Endpoint",
        "difficulty": "medium",
        "description": "A Flask stub is missing a route. Add GET /items/{id}.",
        "instructions": "Complete the Flask app by adding a GET /items/<id> route that returns JSON: {\"id\": <id>, \"name\": \"Item <id>\"}",
        "starter_code": "from flask import Flask, jsonify\napp = Flask(__name__)\n\n@app.route('/items')\ndef list_items():\n    return jsonify([])\n\n# TODO: add GET /items/<id> route here\n\nif __name__ == '__main__':\n    # Test the route\n    client = app.test_client()\n    r = client.get('/items/42')\n    print(r.get_json())\n",
        "hints": [
            "Use @app.route('/items/<int:id>') decorator.",
            "The function should return jsonify({'id': id, 'name': f'Item {id}'}).",
            "Make sure to define the function after the decorator."
        ],
        "tests": [
            {"description": "Response contains correct id", "check": "output_contains", "value": "42"},
            {"description": "Response contains name field", "check": "output_contains", "value": "Item 42"}
        ],
        "simulation_id": 1
    },
    {
        "id": 3,
        "title": "Database Connection",
        "difficulty": "hard",
        "description": "A Python script has the wrong DB host. Fix the connection string.",
        "instructions": "The script connects to 'localhost' but in a containerised environment it should connect to 'postgres'. Fix the DATABASE_URL.",
        "starter_code": "import os\n\nDATABASE_URL = \"postgresql://user:pass@localhost:5432/mydb\"\n\ndef get_db_host(url):\n    # Parse and return the host from the URL\n    parts = url.split('@')\n    host_port = parts[1].split('/')[0]\n    host = host_port.split(':')[0]\n    return host\n\nhost = get_db_host(DATABASE_URL)\nprint(f\"Connecting to: {host}\")\nif host == 'postgres':\n    print('Connection config: OK')\nelse:\n    print('Connection config: WRONG HOST')\n",
        "hints": [
            "In Docker Compose, services connect to each other by service name.",
            "Replace 'localhost' with 'postgres' in the DATABASE_URL string.",
            "The correct URL is: postgresql://user:pass@postgres:5432/mydb"
        ],
        "tests": [
            {"description": "Host is postgres not localhost", "check": "code_contains", "value": "@postgres:"},
            {"description": "Output confirms correct config", "check": "output_contains", "value": "Connection config: OK"}
        ],
        "simulation_id": 1
    }
]

@r.get("/shadow/challenges")
def shadow_challenges(u=Depends(current_user)):
    return SHADOW_CHALLENGES
