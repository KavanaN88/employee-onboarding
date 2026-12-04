"""RAG: retrieves only approved documents the caller's role may read; answers carry sources, or an honest 'not found'.
Retrieval here is keyword/TF-style so it runs with no API key. To use embeddings + an LLM (Gemini, FAISS/Chroma), replace retrieve()/answer()."""
import re
from collections import Counter
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from .db import get_db
from . import models as m
from .deps import current_user
r = APIRouter(prefix="/api/assistant", tags=["assistant"])
STOP = set("the a an of to is are for and or in on my how what do i can we you with at be".split())
def toks(s): return [w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP]
def retrieve(db, role, q, k=2):
    qt = Counter(toks(q)); out = []
    for d in db.query(m.CompanyDocument).filter_by(approved=True):
        if role not in d.audience.split(","): continue
        for para in [p for p in d.content.split("\n") if p.strip()]:
            s = sum(qt[w] for w in set(toks(para)) if w in qt) + 2 * sum(w in toks(d.title) for w in qt)
            if s >= 2: out.append((s, d.title, para.strip()))
    return sorted(out, reverse=True)[:k]
class Q(BaseModel): question: str
@r.post("/ask")
def ask(b: Q, db: Session = Depends(get_db), u=Depends(current_user)):
    hits = retrieve(db, u.role, b.question)
    if hits: text = hits[0][2]; src = sorted({h[1] for h in hits}); found = True
    else: text = "I couldn’t find reliable information about that in the documents you can access. Please ask HR or your manager."; src = []; found = False
    db.add(m.ChatMessage(user_id=u.id, role="user", text=b.question)); db.add(m.ChatMessage(user_id=u.id, role="assistant", text=text, sources=src)); db.commit()
    return {"answer": text, "sources": src, "grounded": found}
@r.get("/history")
def history(db: Session = Depends(get_db), u=Depends(current_user)):
    return [{"role": x.role, "text": x.text, "sources": x.sources or []} for x in db.query(m.ChatMessage).filter_by(user_id=u.id).order_by(m.ChatMessage.id).limit(100)]
