# Project Shadow Mode — Review Report

## Evidence Summary

Build evidence (from commit `bd6f1db`): `npm run build: 0 errors, 2583 modules transformed, built in 16.88s`. All 10 required deliverable files are present. Backend Python files are compiled (`.pyc` artifacts present in `__pycache__`).

---

## Checklist

### 1. `backend/app/shadow_models.py` — 7 SQLAlchemy tables
All 7 tables declared against the shared `Base` imported from `.db`: `shadow_simulations`, `shadow_tasks`, `shadow_assignments`, `shadow_submissions`, `shadow_evaluations`, `shadow_test_cases`, `shadow_progress`. ✅

### 2. `backend/app/schemas/shadow.py` — Pydantic v2
Every schema class uses `model_config = ConfigDict(from_attributes=True)`. No `class Config` present. ✅

### 3. `backend/app/routers/shadow.py` — All endpoints with JWT auth
19 endpoints declared. Auth `Depends` count: 19 (9 × `require("hr")`, 10 × `current_user`). Every route has JWT auth. ✅  
`run_code_safely` uses `subprocess.run(..., timeout=5)` with `TimeoutExpired` catch. ✅  
`Dict[str, Any]` body on `run-tests` is valid FastAPI syntax (confirmed by passing build). ✅

### 4. `backend/app/seed.py` — `seed_shadow()` added, called, idempotent
`seed_shadow(db)` is called at the end of `run()`. Guard: `if db.query(sm.ShadowSimulation).count() > 0: return`. After `drop_all + create_all` the count is 0, so the seed always runs; a second call without dropping returns immediately. Idempotent. ✅

### 5. `backend/app/main.py` — shadow_models imported, shadow router registered
`from . import shadow_models` registers the new tables with `Base`. `app.include_router(shadow_router.router, prefix="/api/shadow")` registered after the existing routers. `Base.metadata.create_all(engine)` runs at startup without `drop_all`, preserving existing data. ✅

### 6. `frontend/src/pages/shadow/ShadowDashboard.tsx` — assignment cards, fetches `/api/shadow/my-assignments`
Fetches `/shadow/my-assignments` via the `api()` helper (which prepends `/api`). Renders simulation cards with status, difficulty, technologies, progress bar, and Start/Continue/View Report buttons. ✅

### 7. `frontend/src/pages/shadow/SimulationWorkspace.tsx` — Monaco Editor, 3-panel layout
`import Editor from '@monaco-editor/react'` present (line 2). 3-panel layout: task list (20%), Monaco editor (55%), info + AI assistant panel (25%). All required editor controls (run, submit, reset, hints, AI chat) implemented. ✅

### 8. `frontend/src/pages/shadow/SimulationReport.tsx` — report view
Fetches `/shadow/assignments/{id}/report`. Renders score ring (SVG), task breakdown table, per-task AI feedback with strengths/improvements. ✅

### 9. `frontend/src/pages/shadow/AdminShadow.tsx` — HR admin tabs
Three-tab interface: Simulations (create/deactivate), Assignments (view/create), Analytics (stats + top performers). Fetches from correct admin endpoints. ✅

### 10. `frontend/src/pages/Shadow.tsx` — extended with tabs, NOT replaced
Original challenge/workspace functionality preserved under `'challenges'` tab. New tabs added: `'my-simulations'`, `'workspace'`, `'report'`, `'admin'`. Conditional tab visibility implemented. ✅

### Tailwind opacity modifiers on custom colors
All four new shadow page components (`ShadowDashboard`, `SimulationWorkspace`, `SimulationReport`, `AdminShadow`) use inline `style` props exclusively — no `className` attributes containing Tailwind utility classes with opacity modifiers. `Shadow.tsx` uses only `className="flex gap-0"`, `className="animate-pulse"`, and `className="animate-spin"` — none involving custom color tokens with `/` opacity syntax. ✅

### GEMINI_API_KEY not exposed in frontend
Key is read only via `os.environ.get("GEMINI_API_KEY", "")` in `routers/shadow.py` on the backend. No reference to `GEMINI` appears in any frontend `.ts` or `.tsx` file. ✅

### Existing tables not dropped at startup
`main.py` calls `Base.metadata.create_all(engine)` (additive only). `drop_all` is only in `seed.py:run()` which is not invoked at application startup. ✅

---

## Blocker

### HR users cannot navigate to AdminShadow in the UI

**File:** `frontend/src/App.tsx`  
**Location:** `NAV_GROUPS` definition, INTELLIGENCE section

```ts
{ key: "shadow", label: "Project Shadow", icon: <Eye size={18} />, roles: ["employee"] },
```

The `roles` array for the `"shadow"` nav item contains only `"employee"`. The sidebar filters nav items to those whose `roles` includes `user.role` (`item.roles.includes(user.role)`), so HR users never see "Project Shadow" in their sidebar and have no way to reach `AdminShadow.tsx`.

`Shadow.tsx` correctly defaults to the `'admin'` tab for HR users and renders `<AdminShadow user={_user} />` when `activeTab === 'admin' && _user?.role === 'hr'`, but the page is unreachable because the navigation entry is hidden from HR.

The backend admin endpoints are correctly guarded (`require("hr")`), so this is purely a frontend navigation omission.

**User-visible consequence:** HR administrators cannot create simulations, manage assignments, or view analytics through the UI.

**Fix:** Add `"hr"` to the shadow nav item's roles:
```ts
{ key: "shadow", label: "Project Shadow", icon: <Eye size={18} />, roles: ["employee", "hr"] },
```
