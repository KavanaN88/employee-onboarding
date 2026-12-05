from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .db import Base, engine
from . import auth, lab, work, hr, assistant
from . import shadow_models  # registers new tables with Base
from .routers import contact, jobs, shadow as shadow_router
from .routers.twin import router as twin_router
from .routers.copilot import router as copilot_router
from .routers.dependencies import router as dep_router
Base.metadata.create_all(engine)
app = FastAPI(title="Intelligent Employee Readiness Lab API", description="Demo data is sample data; evaluators are mock/rule-based unless noted.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins.split(","), allow_methods=["*"], allow_headers=["*"])
for mod in (auth, lab, work, hr, assistant, contact, jobs): app.include_router(mod.r)
app.include_router(shadow_router.router, prefix="/api/shadow")
app.include_router(twin_router, prefix="/api/twin", tags=["twin"])
app.include_router(copilot_router, prefix="/api/copilot", tags=["copilot"])
app.include_router(dep_router, prefix="/api/dependencies", tags=["dependencies"])
@app.get("/api/health")
def health(): return {"ok": True}
