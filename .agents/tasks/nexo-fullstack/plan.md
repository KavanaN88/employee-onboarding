# Implementation Plan — NEXO Intelligent Employee Readiness Lab

## Codebase snapshot (read before implementing)

| Item | Detail |
|---|---|
| Backend entry | `backend/app/main.py` — registers routers via `app.include_router(mod.r)` for `auth, lab, work, hr, assistant` |
| Backend DB | SQLAlchemy, `Base.metadata.create_all(engine)` runs at startup — new models auto-create their tables |
| Existing routers | Flat files: `auth.py`, `lab.py`, `work.py`, `hr.py`, `assistant.py` — all use prefix `/api` |
| Frontend build | `cd frontend && npm run build` → `tsc && vite build` — must report 0 errors |
| Frontend routes | `App.tsx` defines public + authenticated routes; Navbar in `components/Navbar.tsx` |
| Public pages | `Welcome`, `AboutUs`, `Careers`, `LifeAtCompany`, `Resources`, `Contact`, `Register` all exist |
| Auth pages | `Login.tsx` (standalone, referenced from `/login`), `Register.tsx` (at `/register`, calls `POST /api/auth/register`) |
| Tailwind | `tailwind.config.js` already has many tokens; PostCSS with `tailwindcss` + `autoprefixer` |
| CSS constraint | **NEVER** use Tailwind opacity modifiers on custom colors (`bg-cy/20`, `bg-navy/50`). Use `rgba()` or `style={{backgroundColor:'rgba(...)'}}` |
| Demo accounts | `hr@demo.io`, `manager@demo.io`, `dev@demo.io` / `Demo@1234` — must stay working |
| Image assets | `/images/nexo-building.jpg`, `/images/office.jpg`, `/images/team.jpg` already in `frontend/public/images/` |

---

## Phase 2 — Design system

- [ ] 1. Add NEXO color tokens to `tailwind.config.js`.
      Add these exact names under `theme.extend.colors` while keeping every existing token unchanged:
      `nexoPrimaryNavy: '#0B1733'`, `nexoDeepNavy: '#101D3A'`, `nexoCorporateBlue: '#315CEB'`,
      `nexoPurpleAccent: '#6954E8'`, `nexoWhite: '#FFFFFF'`, `nexoLightBg: '#F5F7FB'`,
      `nexoPrimaryText: '#17233B'`, `nexoSecondaryText: '#788398'`, `nexoBorder: '#E4E8F0'`,
      `nexoSuccess: '#22C55E'`, `nexoWarning: '#F59E0B'`, `nexoError: '#EF4444'`.
      Do not remove existing tokens; append only.
      Files: `frontend/tailwind.config.js`
      Verify: `cd frontend && npm run build` — 0 errors, `dist/` produced.

---

## Phase 3 — Navbar brand rename

- [ ] 2. Update `Navbar.tsx` brand text and navigation.
      In `HexLogo()`, change the `<span>` text from `"READINESS LAB"` to `"NEXO"`.
      In `NAV_LINKS`, change `{ label: "Life at Company", to: "/life-at-company" }` to
      `{ label: "Life at NEXO", to: "/life-at-nexo" }`.
      Add a second entry keeping `/life-at-company` working — do this by keeping the old link
      or by routing both in App.tsx (see item 3).
      Files: `frontend/src/components/Navbar.tsx`
      Verify: `cd frontend && npm run build` — 0 errors.

- [ ] 3. Add `/life-at-nexo` route to `App.tsx` while preserving `/life-at-company`.
      In the `<Routes>` block, add:
      `<Route path="/life-at-nexo" element={<LifeAtCompany />} />`
      Keep the existing `<Route path="/life-at-company" element={<LifeAtCompany />} />` unchanged.
      This satisfies both the new brand URL and backward compatibility.
      Files: `frontend/src/App.tsx`
      Verify: `cd frontend && npm run build` — 0 errors.

---

## Phase 4 — Backend: new models, routers, and endpoints

> Items 4–8 are ordered by dependency. Item 4 must land before 5; items 5 and 6 are independent of each other.

- [ ] 4. Add `ContactMessage` and `JobOpening` models to `models.py`.
      Append the two classes at the end of the file. Do not alter or reorder existing classes.

      ```python
      class ContactMessage(Base):
          __tablename__ = "contact_messages"
          id = pk(); name = Column(String(100)); email = Column(String(120))
          subject = Column(String(200)); message = Column(Text)
          created_at = Column(DateTime, default=now)

      class JobOpening(Base):
          __tablename__ = "job_openings"
          id = pk(); title = Column(String(150)); department = Column(String(80))
          description = Column(Text); skills = Column(JSON)
          experience = Column(String(60)); employment_type = Column(String(30))
          location = Column(String(100)); is_active = Column(Boolean, default=True)
          created_at = Column(DateTime, default=now)
      ```

      `Base.metadata.create_all(engine)` already runs at startup in `main.py`, so the two new tables
      are created on next server start without touching existing tables.
      Files: `backend/app/models.py`
      Verify: start the backend (`uvicorn app.main:app --reload` from `backend/`) — no traceback,
      `GET /api/health` returns `{"ok": true}`.

- [ ] 5. Create `backend/app/routers/contact.py`.
      First create the `routers/` package: add an empty `backend/app/routers/__init__.py`.
      Then create `contact.py`:

      ```python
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
      ```

      This endpoint is public (no auth dependency) so the Contact page can call it without a token.
      Files: `backend/app/routers/__init__.py`, `backend/app/routers/contact.py`
      Verify: `cd frontend && npm run build` is unaffected; backend health check still passes.

- [ ] 6. Create `backend/app/routers/jobs.py`.

      ```python
      from fastapi import APIRouter, Depends, HTTPException
      from pydantic import BaseModel
      from typing import List, Optional
      from sqlalchemy.orm import Session
      from ..db import get_db
      from .. import models as m
      from ..deps import require

      r = APIRouter(prefix="/api", tags=["jobs"])

      class JobIn(BaseModel):
          title: str; department: str; description: str
          skills: List[str] = []; experience: str = ""
          employment_type: str = "Full-time"; location: str = ""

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
          db.add(job); db.commit()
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
      ```

      Files: `backend/app/routers/jobs.py`
      Verify: backend health check still passes after including the router (see item 7).

- [ ] 7. Add a `GET /api/departments` endpoint and register all new routers in `main.py`.
      Departments already exist in the database (seeded by `seed.py`).
      Add a one-line endpoint directly in `hr.py` (it already has `r = APIRouter(prefix="/api")`):

      ```python
      @r.get("/departments")
      def list_departments(db: Session = Depends(get_db)):
          return [{"id": d.id, "code": d.code, "name": d.name, "description": d.description}
                  for d in db.query(m.Department).order_by(m.Department.name)]
      ```

      Then update `main.py` to import and register the two new routers:

      ```python
      from fastapi import FastAPI
      from fastapi.middleware.cors import CORSMiddleware
      from .config import settings
      from .db import Base, engine
      from . import auth, lab, work, hr, assistant
      from .routers import contact, jobs
      Base.metadata.create_all(engine)
      app = FastAPI(title="Intelligent Employee Readiness Lab API",
                    description="Demo data is sample data; evaluators are mock/rule-based unless noted.")
      app.add_middleware(CORSMiddleware,
                         allow_origins=settings.cors_origins.split(","),
                         allow_methods=["*"], allow_headers=["*"])
      for mod in (auth, lab, work, hr, assistant, contact, jobs):
          app.include_router(mod.r)
      @app.get("/api/health")
      def health(): return {"ok": True}
      ```

      Files: `backend/app/hr.py`, `backend/app/main.py`
      Verify: `GET /api/departments` returns the four seeded departments;
      `GET /api/jobs` returns `[]` (table is empty until seeded in item 8);
      `GET /api/health` still returns `{"ok": true}`.

- [ ] 8. Seed `job_openings` in `backend/app/seed.py`.
      The existing `run()` function calls `Base.metadata.drop_all(engine)` at the top — do NOT modify
      that function. Instead, add a **separate** function `seed_jobs(db)` and call it at the end of
      `run()` only if the `job_openings` table is empty. This protects existing data when seed is
      re-run in development.

      Add after the existing `run()` function:

      ```python
      def seed_jobs(db):
          if db.query(m.JobOpening).count() > 0:
              return
          jobs = [
              m.JobOpening(title="Senior Frontend Developer", department="Frontend Engineering",
                  description="Build and maintain high-performance React applications for NEXO's digital platform.",
                  skills=["React", "TypeScript", "Tailwind CSS"], experience="4+ years",
                  employment_type="Full-time", location="London, UK"),
              m.JobOpening(title="AI/ML Engineer", department="AI & Machine Learning",
                  description="Design and deploy machine learning models for intelligent automation.",
                  skills=["Python", "TensorFlow", "PyTorch"], experience="3+ years",
                  employment_type="Full-time", location="London, UK"),
              m.JobOpening(title="Data Analyst", department="Data Science & Analytics",
                  description="Analyse complex datasets to drive business decisions and reporting.",
                  skills=["SQL", "Python", "Power BI"], experience="2+ years",
                  employment_type="Full-time", location="Remote"),
              m.JobOpening(title="DevOps Engineer", department="Platform & DevOps",
                  description="Manage CI/CD pipelines and cloud infrastructure for high availability.",
                  skills=["AWS", "Docker", "Kubernetes", "CI/CD"], experience="3+ years",
                  employment_type="Full-time", location="London, UK"),
              m.JobOpening(title="HR Manager", department="People Operations",
                  description="Lead talent acquisition, employee relations, and HR policy implementation.",
                  skills=["Talent Acquisition", "Employee Relations"], experience="5+ years",
                  employment_type="Full-time", location="London, UK"),
              m.JobOpening(title="Cybersecurity Analyst", department="Cybersecurity",
                  description="Monitor, detect, and respond to security threats across NEXO infrastructure.",
                  skills=["Threat Analysis", "SIEM", "Incident Response"], experience="3+ years",
                  employment_type="Full-time", location="London, UK"),
              m.JobOpening(title="Marketing Executive", department="Marketing & Sales",
                  description="Drive digital marketing campaigns and grow NEXO's brand presence.",
                  skills=["Digital Marketing", "SEO", "Content Strategy"], experience="2+ years",
                  employment_type="Full-time", location="Hybrid"),
              m.JobOpening(title="Research Scientist", department="Research & Development",
                  description="Conduct applied research and prototype next-generation technology solutions.",
                  skills=["Innovation", "Prototyping", "Applied Research"], experience="5+ years",
                  employment_type="Full-time", location="London, UK"),
          ]
          db.add_all(jobs); db.commit()
      ```

      In `run()`, add `seed_jobs(db)` just before `db.close()`.
      Files: `backend/app/seed.py`
      Verify: restart backend; `GET /api/jobs` returns 8 listings.

---

## Phase 5 — Sidebar brand rename in `App.tsx`

- [ ] 9. Change all sidebar and topbar occurrences of "Nimbus Dynamics" and the primary label to
      show `"NEXO"` / `"Readiness Lab"`.
      In `App.tsx`:
      - In the desktop `Sidebar` component's logo area, the two `<div>` text nodes currently show
        `"Readiness Lab"` (first line) and `"Nimbus Dynamics"` (second line).
        Change second line to `"NEXO"` and first line to `"Readiness Lab"` — i.e., swap them so the
        bold name is `"NEXO"` and the subtitle is `"Readiness Lab"`.
        More precisely: set the bold div text to `"NEXO"` (font-weight 700) and the muted div text to
        `"Readiness Lab"`. This matches the requirement "NEXO / Readiness Lab".
      - Apply the same change in the mobile drawer logo section.
      - In `TopBar`, the breadcrumb prefix `"Readiness Lab"` → `"NEXO"`.
      - In the `Login.tsx` left-panel heading, change `"Readiness Lab"` → `"NEXO"` and
        the subtitle `"Nimbus Dynamics — Intelligent Employee Platform"` →
        `"Intelligent Employee Readiness Lab"`.
      Files: `frontend/src/App.tsx`, `frontend/src/pages/Login.tsx`
      Verify: `cd frontend && npm run build` — 0 errors.

---

## Phase 6 — Frontend API integrations

> These items depend on the backend routes from Phase 4 (items 4–8) being present, but they can be
> implemented and built as TypeScript before the backend runs; the type compiler does not hit the network.

- [ ] 10. Add API helper functions to `frontend/src/api.ts`.
       The current `api.ts` exports `api<T>()` and `download()`. Append three typed helpers that
       call the new endpoints without sending an auth token (public endpoints):

       ```ts
       export async function fetchJobs(): Promise<JobListing[]> {
         const r = await fetch("/api/jobs");
         if (!r.ok) throw new Error("Failed to load jobs");
         return r.json();
       }

       export async function fetchDepartments(): Promise<DepartmentItem[]> {
         const r = await fetch("/api/departments");
         if (!r.ok) throw new Error("Failed to load departments");
         return r.json();
       }

       export async function submitContact(payload: {
         name: string; email: string; subject: string; message: string;
       }): Promise<void> {
         const r = await fetch("/api/contact", {
           method: "POST",
           headers: { "Content-Type": "application/json" },
           body: JSON.stringify(payload),
         });
         if (!r.ok) {
           const data = await r.json().catch(() => ({}));
           throw new Error((data as any).detail ?? "Submission failed");
         }
       }

       export type JobListing = {
         id: number; title: string; department: string; description: string;
         skills: string[]; experience: string; employment_type: string; location: string;
       };

       export type DepartmentItem = {
         id: number; code: string; name: string; description: string;
       };
       ```

       Files: `frontend/src/api.ts`
       Verify: `cd frontend && npm run build` — 0 errors.

- [ ] 11. Update `Careers.tsx` to load job listings from the API.
       Replace the hardcoded `const JOBS = [...]` array with a live API call.
       At the top of the component, import `fetchJobs` and `JobListing` from `../api`.
       Add state: `const [jobs, setJobs] = useState<JobListing[]>([]);` and an effect that
       calls `fetchJobs().then(setJobs).catch(() => {})` on mount.
       Change the render from `{JOBS.map(...)}` to `{jobs.map(...)}`.
       The `JobCard` component already renders `title`, `dept`, `type`, `level`, `desc`, `skills` —
       map API fields: `job.department` → `dept`, `job.employment_type` → `type`,
       `job.experience` → `level`, `job.description` → `desc`, `job.skills` → `skills`.
       Show a loading state (`<p>Loading…</p>`) while `jobs.length === 0`.
       Do not remove the `BENEFITS` section, the hero, or any other existing section.
       The CSS constraint applies: do not add any Tailwind opacity modifiers on custom colors.
       Files: `frontend/src/pages/Careers.tsx`
       Verify: `cd frontend && npm run build` — 0 errors (TypeScript must accept the type mapping).

- [ ] 12. Update `AboutUs.tsx` departments section to load from the API.
       The file currently uses a hardcoded `const DEPARTMENTS = [...]` array for the department cards.
       The `DepartmentCard` component renders `name`, `desc`, `hierarchy` (an array of strings).
       Import `fetchDepartments` and `DepartmentItem` from `../api`.
       Add state `const [apiDepts, setApiDepts] = useState<DepartmentItem[]>([]);` and an effect
       to populate it on mount.
       Map each `DepartmentItem` to the shape `DepartmentCard` expects:
       set `name` from `d.name`, `desc` from `d.description`, `key` from `d.code`,
       and `hierarchy` to `[]` (the backend does not return hierarchy — keep the hardcoded
       hierarchy from the existing `DEPARTMENTS` by merging: find the matching entry by code
       and use its `hierarchy` if present, else `[]`).
       The `icon` field: use the matching icon from the hardcoded array if the code matches,
       else a default icon.
       Specifically: keep the hardcoded `DEPARTMENTS` array as a lookup table for `icon` and
       `hierarchy`; replace only the displayed set with the API result, falling back to the
       hardcoded array when the API returns an empty array (network error).
       Files: `frontend/src/pages/AboutUs.tsx`
       Verify: `cd frontend && npm run build` — 0 errors.

- [ ] 13. Update `Contact.tsx` to POST to `/api/contact`.
       Currently `handleSubmit` just sets `setSubmitted(true)` without an API call.
       Replace with an async handler that calls `submitContact(form)` from `../api`.
       Add `loading` and `error` state.
       On success: set `submitted(true)`.
       On error: show the error message beneath the form in a `<p style={{color:'#EF4444'}}>`.
       Do not change the form layout, fields, or existing validation.
       Files: `frontend/src/pages/Contact.tsx`
       Verify: `cd frontend && npm run build` — 0 errors.

---

## Phase 7 — Authenticated dashboard: sidebar color

- [ ] 14. Update authenticated sidebar background color to exactly `#0B1733`.
       In `App.tsx`, the `Sidebar` component's outer `<div>` has `background: "#0B1423"`.
       Change it to `background: "#0B1733"` (the NEXO Primary Navy token).
       Apply the same change to the mobile drawer `<div>` that has `background: "#0B1423"`.
       Do not change any other sidebar styles.
       Files: `frontend/src/App.tsx`
       Verify: `cd frontend && npm run build` — 0 errors.

---

## Phase 8 — Build verification

- [ ] 15. Run the full frontend build and fix any remaining TypeScript or PostCSS errors.
       This item is a catch-all: run `cd c:\Users\kavan\Downloads\readiness-lab\readiness-lab\frontend && npm run build`.
       If errors appear:
       - TypeScript "property does not exist" → fix the type mapping in the affected page.
       - PostCSS "Cannot apply unknown utility class" → a Tailwind opacity modifier on a custom
         color was introduced; replace with `rgba()` inline style.
       - Any other TS error → fix at the source.
       The build must complete with 0 errors before this item is checked off.
       Files: whichever files the compiler reports errors in.
       Verify: `npm run build` exits with code 0 and writes `dist/`.

---

## Phase 9 — Final report

- [ ] 16. Write the final implementation report to
       `c:\Users\kavan\Downloads\readiness-lab\readiness-lab\.agents\tasks\nexo-fullstack\final-report.md`.
       The report must cover:
       - What was changed in each phase (2–8), with the specific files touched.
       - Which backend endpoints were added (`POST /api/contact`, `GET /api/jobs`,
         `POST /api/jobs`, `PATCH /api/jobs/{id}`, `GET /api/departments`).
       - Which existing endpoints were preserved unchanged.
       - Build result (`npm run build` exit code 0 confirmed).
       - Demo accounts confirmed still working.
       - Any known limitations or deferred items.
       Files: `.agents/tasks/nexo-fullstack/final-report.md`
       Verify: file exists and is non-empty.

---

## Digest

### Files touched

| File | Block / function to change | Tests / verification |
|---|---|---|
| `frontend/tailwind.config.js` | `theme.extend.colors` object — append 11 `nexo*` tokens | `npm run build` → 0 errors |
| `frontend/src/components/Navbar.tsx` | `HexLogo()` span text; `NAV_LINKS` array entry for life-at-nexo | `npm run build` → 0 errors |
| `frontend/src/App.tsx` | Add `/life-at-nexo` route; sidebar background `#0B1733`; topbar breadcrumb text; sidebar brand text (all 3 occurrences: desktop logo, mobile logo, collapsed) | `npm run build` → 0 errors |
| `frontend/src/pages/Login.tsx` | Left-panel heading `"NEXO"` + subtitle update | `npm run build` → 0 errors |
| `frontend/src/api.ts` | Append `fetchJobs`, `fetchDepartments`, `submitContact`, `JobListing`, `DepartmentItem` | `npm run build` → 0 errors |
| `frontend/src/pages/Careers.tsx` | Replace hardcoded `JOBS` array with `fetchJobs()` state + effect | `npm run build` → 0 errors |
| `frontend/src/pages/AboutUs.tsx` | Replace departments render with API-merged data | `npm run build` → 0 errors |
| `frontend/src/pages/Contact.tsx` | `handleSubmit` → async, calls `submitContact()` | `npm run build` → 0 errors |
| `backend/app/models.py` | Append `ContactMessage` and `JobOpening` classes | Server starts, `/api/health` → `{"ok":true}` |
| `backend/app/routers/__init__.py` | New empty file (package marker) | n/a |
| `backend/app/routers/contact.py` | New file: `POST /api/contact` public endpoint | `GET /api/health` passes |
| `backend/app/routers/jobs.py` | New file: `GET /api/jobs` (public), `POST /api/jobs` (hr), `PATCH /api/jobs/{id}` (hr) | `GET /api/jobs` returns array |
| `backend/app/hr.py` | Append `GET /api/departments` endpoint | `GET /api/departments` returns 4 depts |
| `backend/app/main.py` | Import `contact`, `jobs` from `.routers`; add to include_router loop | Server starts cleanly |
| `backend/app/seed.py` | Append `seed_jobs(db)` function; call it inside `run()` | `GET /api/jobs` returns 8 listings after seed |
| `.agents/tasks/nexo-fullstack/final-report.md` | New file | File exists, non-empty |

### What was verified today (planning step)

- Build command: `cd frontend && npm run build` (`tsc && vite build`)
- Backend start: `uvicorn app.main:app --reload` from `backend/`
- Existing routes preserved: all `auth`, `lab`, `work`, `hr`, `assistant` router modules untouched
- Tailwind config: verified no existing opacity modifiers on custom colors in the token list
- `Base.metadata.create_all(engine)` confirmed in `main.py` line 6 — new models auto-migrate
- `/life-at-company` route already exists in `App.tsx`; adding `/life-at-nexo` is additive only
- `seed.py` `run()` calls `drop_all` then `create_all` — `seed_jobs` is guard-gated with a count check so re-seeding dev is safe; production never calls `run()` again
