# NEXO — Comprehensive Project Audit Report

**Date:** 2026-12-05  
**Auditor:** Senior Full-Stack Architect (AI Agent)  
**Project:** Intelligent Employee Readiness Lab (NEXO)  
**Stack:** FastAPI + SQLAlchemy (PostgreSQL) · React + TypeScript + Vite

---

## 1. Architecture Overview

```
backend/
  app/
    main.py          — FastAPI app factory, router registration
    models.py        — SQLAlchemy ORM (22 tables)
    shadow_models.py — Shadow-mode ORM (7 tables)
    auth.py          — /api/auth/* (login, register, activate, me)
    lab.py           — /api/simulations/*, /api/twin/*, /api/training/*, /api/shadow/challenges
    work.py          — /api/tasks, /api/reports, /api/notifications, /api/feedback, /api/onboarding
    hr.py            — /api/recruitment/*, /api/org/*, /api/analytics, /api/reports/*
    assistant.py     — /api/assistant/ask, /api/assistant/history
    routers/
      contact.py     — /api/contact
      jobs.py        — /api/jobs (CRUD for JobOpening)
      shadow.py      — /api/shadow/* (full Shadow Mode system)
      twin.py        — /api/twin/* (Digital Twin Analysis)

frontend/src/
  pages/
    Basic.tsx        — Dashboard (employee / manager / HR variants), Onboarding, Notifications
    Lab.tsx          — Failure Simulator, Digital Twin (via shadow/twin sub-components), Skills
    Work.tsx         — My Work, Recruitment, Reverse Onboarding, AI Assistant
    Portal.tsx       — Manager Portal
    Analytics.tsx    — Analytics & Reports
    Shadow.tsx       — Project Shadow Mode (tab container)
    Settings.tsx     — Profile & preferences (largely static)
    shadow/
      ShadowDashboard.tsx     — employee assignment list
      SimulationWorkspace.tsx — full coding IDE with task runner
      SimulationReport.tsx    — post-completion score report
      AdminShadow.tsx         — HR admin for creating simulations/assignments
      ShadowOnboarding.tsx    — AI-driven project onboarding flow
  api.ts             — shared fetch helper + typed API helpers
```

---

## 2. Feature Status Matrix

| Feature | Module | Status | Notes |
|---|---|---|---|
| **Authentication — login/token** | auth.py | ✅ Fully implemented | JWT, role-aware |
| **Authentication — register (employee)** | auth.py | ✅ Fully implemented | Activation-token flow; activation email is mocked |
| **Authentication — manager/HR creation** | auth.py | ✅ Implemented (via seed/HR approval) | No self-service; must be seeded or approved |
| **Auth activation email** | auth.py | ⚠️ Partially implemented | Token returned in JSON; no actual email dispatch |
| **Dashboard — employee** | Basic.tsx | ✅ Implemented but needs improvement | Skill radar uses hardcoded demo data |
| **Dashboard — manager** | Basic.tsx | ✅ Implemented | Real data from /analytics, /team, /reports |
| **Dashboard — HR** | Basic.tsx | ✅ Implemented | Real data from /analytics, /recruitment/candidates |
| **Smart Onboarding** | work.py + Basic.tsx | ✅ Fully implemented | Tasks persisted, toggles work |
| **My Work / Tasks** | work.py + Work.tsx | ✅ Fully implemented | CRUD tasks, blocker reporting, status updates |
| **Daily Reports** | work.py + Work.tsx | ✅ Implemented but needs improvement | Summariser is rule-based regex; LLM hook present but not wired |
| **Notifications** | work.py + Basic.tsx | ✅ Fully implemented | Read/unread, bell badge, real-time count |
| **Failure Simulator** | lab.py + Lab.tsx | ⚠️ Partially implemented | Only 2 scenarios (db-conn, env-var) hardcoded in CHECKS dict; only checks string patterns in submitted text, not real execution |
| **Shadow Mode — Legacy Challenges** | lab.py + Shadow.tsx | ⚠️ Partially implemented | 3 challenges hardcoded in SHADOW_CHALLENGES list; sandbox runs real Python; submission links to sim attempt |
| **Shadow Mode — My Simulations (new)** | shadow.py + ShadowDashboard.tsx | ✅ Implemented but needs improvement | Full assignment lifecycle with DB persistence; requires HR to seed simulation data first |
| **Shadow Mode — Simulation Workspace** | shadow.py + SimulationWorkspace.tsx | ✅ Implemented but needs improvement | Monaco-style textarea editor; runs Python only; test-case evaluation works |
| **Shadow Mode — Simulation Report** | shadow.py + SimulationReport.tsx | ✅ Fully implemented | Per-task scores, strengths/improvements, AI feedback |
| **Shadow Mode — Admin (HR)** | shadow.py + AdminShadow.tsx | ✅ Fully implemented | Create/edit/delete simulations, assign to employees, analytics view |
| **Shadow Mode — AI Onboarding** | shadow.py + ShadowOnboarding.tsx | ✅ Implemented but needs improvement | Identify employee → AI-assign project + generate timeline; Gemini optional with static fallback |
| **Digital Twin — Self-Assessment** | twin.py + Lab.tsx | ✅ Fully implemented | Skill form, DB-persisted |
| **Digital Twin — Analysis** | twin.py + Lab.tsx | ✅ Implemented but needs improvement | Gemini-driven gap analysis with fallback; writes to DB; recommended paths generated |
| **Digital Twin — Verified Skills** | twin.py + Lab.tsx | ⚠️ Partially implemented | Without Gemini key, verified_rating = self_rating (no independent verification) |
| **Skills Development** | lab.py + Lab.tsx | ⚠️ Partially implemented | Recommendations based on skill gaps work; assigned training stored; skill levels only updated after passed simulation |
| **Recruitment — Upload & Parse** | hr.py + Work.tsx | ✅ Fully implemented | PDF/DOCX parse, keyword match, role recommendations |
| **Recruitment — Interview Notes** | hr.py + Work.tsx | ✅ Fully implemented | Notes update parsed skills and re-rank recommendations |
| **Recruitment — Approve & Activate** | hr.py + Work.tsx | ✅ Fully implemented | Creates User + onboarding tasks; activation token returned (no email) |
| **Reverse Onboarding — Feedback** | work.py/hr.py + Work.tsx | ✅ Fully implemented | Employees submit feedback; stored in DB |
| **Reverse Onboarding — Org Issues** | hr.py + Work.tsx | ⚠️ Partially implemented | /org/analyse does heuristic keyword scan; actual AI analysis absent without Gemini; HR can review/update status |
| **Reverse Onboarding — Issue Resolution UI** | Work.tsx | ⚠️ Partially implemented | List and status update rendered; evidence/detail view missing |
| **AI Assistant** | assistant.py + Work.tsx | ⚠️ Partially implemented | Keyword/TF retrieval from CompanyDocument; no LLM unless Gemini key set; chat history persisted; context-aware per role |
| **Manager Portal** | Portal.tsx | ⚠️ Partially implemented | Tasks and reports real; "Training in Progress" counter always shows 0; Readiness Score column uses `Math.random()` |
| **Analytics** | hr.py + Analytics.tsx | ⚠️ Partially implemented | Stat cards (sessions, avg_score) always 0 (fields not in /analytics response); Simulation Performance chart is hardcoded demo data; Skill Distribution reads /twin/me but maps wrong fields; Export CSV/PDF works |
| **Settings** | Settings.tsx | 🔴 UI-only / mock | Profile fields are `readOnly`; "Save Changes", "Update Password", "Save Preferences" buttons do nothing |
| **Job Listings (public)** | jobs.py + Careers.tsx | ✅ Fully implemented | Public GET; HR CRUD; feeds Careers page |
| **Contact Form** | contact.py + Contact.tsx | ✅ Fully implemented | Stored in DB |
| **Department API** | hr.py | ✅ Fully implemented | Used by Recruitment approval flow |
| **Knowledge Dependency Radar** | — | ❌ Not implemented | Concept only; no backend routes or frontend page |
| **AI Team Collaboration Map** | — | ❌ Not implemented | Concept only |
| **Organizational Memory Time Machine** | — | ❌ Not implemented | assistant.py is a simple keyword search; no knowledge graph, decision timeline, or citation system beyond document title |
| **Predictive Onboarding Bottleneck Detection** | — | ❌ Not implemented | |
| **Org Knowledge Gap Detector** | — | ❌ Not implemented | |
| **AI Mentor Agent** | — | ❌ Not implemented | assistant.py is a stub; no conversational memory or reasoning |
| **Role-Based Digital Workspace** | — | ❌ Not implemented | |
| **Search (top bar)** | App.tsx | 🔴 UI-only | Input rendered; no search logic wired |

---

## 3. Missing API Integrations

| Frontend call | Expected backend route | Actual state |
|---|---|---|
| `download("/reports/summary?fmt=csv", ...)` | `GET /api/reports/summary` | Route is `/api/reports/{kind}` — `kind="summary"` will return analytics data, but `summary` is not explicitly listed as a valid kind; may work but untested |
| Analytics stat card "Total Sessions" → `summary?.sessions` | `GET /api/analytics` returns no `sessions` field | Returns `onboarding_pct / my_attempts / my_open_tasks` for employee; no `sessions` or `avg_score` keys exist |
| Analytics stat card "Avg Score" → `summary?.avg_score` | Same | Same; will always be 0 |
| Analytics stat card "Tasks Completed" → `summary?.tasks_completed` | Same | `tasks_done` exists in manager/HR responses but frontend looks for `tasks_completed` |
| Analytics stat card "Candidates Reviewed" → `summary?.candidates_reviewed` | Same | Not present in any role response |
| Skill Distribution radar in Analytics.tsx reads `/twin/me` and maps `problem_solving`, `technical_skills`, `devops`, `api`, `data`, `communication` | `GET /api/twin/me` returns `{skills: [{skill, level, evaluated, demo}], evidence}` | Field names never match; radar always shows defaults (50 each) |
| Settings "Save Changes" button | No `PATCH /api/auth/me` route | Route does not exist |
| Settings "Update Password" button | No `POST /api/auth/change-password` route | Route does not exist |
| Settings "Save Preferences" (notification toggles) | No `/api/settings` route | Route does not exist |
| Manager Portal "Training in Progress" stat | Reads from local null; no API call | Always 0; `/api/training/mine` exists but is not fetched in Portal.tsx |
| Dashboard employee "Training Modules" stat card | Shows `—`; no value wired | `/api/training/mine` exists but not called from Basic.tsx employee dashboard |
| `POST /api/shadow/timeline/{id}/complete-step/{step_id}` | Referenced in shadow.py (truncated at read limit) | Defined in backend; not called from ShadowOnboarding.tsx frontend |

---

## 4. Hardcoded Values

| Location | Value | Problem |
|---|---|---|
| `lab.py` → `CHECKS` dict | Only `"db-conn"` and `"env-var"` scenarios | All failure simulation logic is hardcoded against exactly 2 scenario slugs; adding a simulation to DB won't work without also adding to `CHECKS` |
| `lab.py` → `SHADOW_CHALLENGES` list | 3 challenges with `simulation_id: 1` | Hardcoded challenge list; `simulation_id: 1` assumes simulation with pk=1 exists |
| `Basic.tsx` → `skillData` | `[{skill: "Problem Solving", value: 65}, ...]` | Static demo array rendered on employee dashboard radar chart; never replaced with real data |
| `Analytics.tsx` → `simData` | `[{name: "DB Failure", score: 72}, ...]` | Hardcoded simulation performance bar chart; always shows same 5 entries |
| `Portal.tsx` → `ReadinessBadge` in team table | `Math.floor(Math.random() * 40) + 60` | Readiness score per team member is random on every render — not persisted, not real |
| `hr.py` → `SKILLS` list | 13 hardcoded skill strings | Resume parsing only matches these exact strings; case-insensitive but no synonyms |
| `hr.py` → `ROLES` dict | 3 hardcoded role codes: `BACKEND`, `FRONT`, `DEVOPS` | Recommendation engine only produces 3 role types regardless of DB departments |
| `hr.py` → `approve()` → employee_code | `f"EMP-{1000 + db.query(func.count(m.User.id)).scalar()}"` | Code generation races under concurrent requests; not sequence-safe |
| `auth.py` → `register()` | Role hardcoded to `"employee"` despite accepting `role` in payload | A caller could send `role: "hr"` but it's silently ignored and set to employee; acceptable but inconsistent |
| `analytics.py` → `export()` | PDF title: `"Readiness Lab report (demo data)"` | Still says "demo data" in export header |
| `work.py` → `report()` → `method` field | `"rule-based summary (swap in an LLM in work.py)"` | Comment leaks into API response JSON |
| `shadow.py` → `ai-assign-project` | Default `ShadowProject` created if none exist | Hardcodes tech stack `["Python", "FastAPI", "React", "TypeScript", "PostgreSQL"]` and 16 estimated hours |
| `twin.py` → `analyze` fallback | Sets `verified_rating = self_rating` with no adjustment | When no Gemini key, the "verified" skill is identical to self-reported; misrepresents validation |

---

## 5. Mock Data Issues

| Location | Mock content | Impact |
|---|---|---|
| Employee Dashboard radar chart (`Basic.tsx` → `skillData`) | 6 static values (65, 72, 58, 80, 70, 75) | Never reflects actual skill levels; always shows same demo profile |
| Analytics "Simulation Performance" bar chart | 5 hardcoded entries (DB Failure 72, API Timeout 85, etc.) | No connection to real `SimulationAttempt` records |
| Analytics stat cards `sessions`, `avg_score`, `tasks_completed`, `candidates_reviewed` | Always 0 (fields absent from API) | Four out of four summary cards show zero |
| Analytics "Skill Distribution" radar | Reads `/twin/me` but maps non-existent field names → always 50 | Shows flat hexagon regardless of actual skill data |
| Manager Portal "Readiness Score" column | `Math.random()` | Different on each page render; non-reproducible |
| Manager Portal "Training in Progress" | Always 0 | Stat card never fetches training data |
| `assistant.py` responses when no documents seeded | Returns "I couldn't find reliable information…" | No documents in DB → assistant effectively broken |
| `twin.py` without Gemini key | `verified_rating = self_rating` | AI analysis is not independent; gap comparison is meaningless |
| Shadow fallback hints in `shadow.py → _fallback_hint()` | Generic static text | Called when no Gemini key; not task-specific |

---

## 6. Broken Navigation

| Nav item | Route key | Verdict |
|---|---|---|
| "My Work" → `work` | Renders `<Work>` | ✅ Works |
| "Project Shadow" → `shadow` | Renders `<Shadow>` | ✅ Works |
| "Failure Simulator" → `fail` | Renders `<Failure>` | ✅ Works |
| "Skills & Digital Twin" → `twin` | Renders `<Twin>` | ✅ Works |
| "Skills Development" → `skills` | Renders `<Skills>` | ✅ Works |
| "AI Assistant" → `assistant` | Renders `<Assistant>` | ✅ Works |
| "Smart Onboarding" → `onboard` | Renders `<Onboarding>` | ✅ Works |
| "Recruitment" → `recruit` | Renders `<Recruitment>` | ✅ Works |
| "Reverse Onboarding" → `reverse` | Renders `<Reverse>` | ✅ Works |
| "Manager Portal" → `portal` | Renders `<Portal>` | ✅ Works |
| "Analytics & Reports" → `analytics` | Renders `<Analytics>` | ✅ Works |
| "Notifications" → `notes` | Renders `<Notifications>` | ✅ Works |
| "Settings" → `settings` | Renders `<Settings>` | ✅ Works |
| Top-bar Search input | No route; input exists | 🔴 Completely non-functional |
| "Shadow" → "Workspace" tab | Only visible when `activeAssignmentId !== null` | ✅ Conditional display is correct |
| Manager Portal → no route to twin data for individual employee | `/api/twin/{uid}` exists | ⚠️ Portal doesn't link to per-employee twin |

**Broken sidebar: none.** All nav keys have matching page imports and cases in `App.tsx`.

---

## 7. Security Concerns

### Critical

| Issue | Location | Detail |
|---|---|---|
| **SECRET_KEY is placeholder** | `backend/.env` | `SECRET_KEY=replace-with-a-long-random-string` — if deployed as-is, JWTs can be forged by anyone who reads this file |
| **GEMINI_API_KEY is empty** | `backend/.env` | Key is blank; all AI features silently fall back to rules/static text. Not a security risk but means all "AI" claims are unverified |
| **Activation token returned in HTTP response** | `auth.py → register()` | Token returned in JSON body instead of emailed; anyone intercepting the registration response gains activation ability |
| **Activation token returned in HTTP response** | `hr.py → approve()` | Same; activation token visible to HR API caller (acceptable) but no expiry enforced |

### High

| Issue | Location | Detail |
|---|---|---|
| **No auth on `GET /api/jobs`** | `jobs.py` | Intentionally public (Careers page) but confirms the endpoint is unauthenticated — acceptable if this is deliberate |
| **No auth on `GET /api/departments`** | `hr.py` | Used by recruitment approval flow; no token required; exposes org structure |
| **Employee can read any user's twin via /api/twin/{uid}** | `lab.py → twin()` | Only manager + hr roles allowed, and manager checks `manager_id`; correct. But the check `t.manager_id != u.id` will raise `AttributeError` if `t.manager_id` is None |
| **`window.prompt()` for blocker input** | `Work.tsx → TaskCard` | Native browser prompt; allows XSS injection of arbitrary text into the `blocker` field which is then stored in the DB and rendered as raw text in multiple tables |
| **Sandbox runs arbitrary Python** | `shadow.py → run_code_safely()` | Uses `subprocess` with a temp file. `timeout=5` mitigates infinite loops but does not sandbox filesystem, network, or OS access; a submitted `import os; os.system("rm -rf /")` would execute |
| **No CSRF protection** | All routes | FastAPI default; acceptable for token-only auth but worth noting |
| **Token stored in localStorage** | `api.ts → tok()` | Vulnerable to XSS; consider HttpOnly cookies |

### Medium

| Issue | Location | Detail |
|---|---|---|
| **No input length validation on most POST bodies** | Multiple routes | `FeedbackIn`, `TaskIn`, `ReportIn` have no max-length constraints beyond Pydantic |
| **Org issue heuristic writes to DB without human review** | `hr.py → analyse()` | Auto-creates `OrgIssue` rows from chat logs; could flood table with noise |
| **Employee can PATCH any task they're assigned** | `work.py → upd_task()` | Status and blocker updates require `t.assignee_id == u.id` — correct. But the check for manager is absent; a manager can patch any task visible to them |

---

## 8. Priority Issue List

### P0 — Blockers (must fix before demo/submission)

| ID | Issue | Location |
|---|---|---|
| P0-01 | `SECRET_KEY` is a placeholder string; JWTs are insecure | `backend/.env` |
| P0-02 | Analytics stat cards show 0 for all four metrics — API response keys don't match frontend field names | `Analytics.tsx` ↔ `hr.py → analytics()` |
| P0-03 | Manager Portal Readiness Score uses `Math.random()` — a re-render changes all scores visually | `Portal.tsx → TeamOverview` |
| P0-04 | Skill Distribution radar in Analytics always shows 50/50/50 — field mapping broken | `Analytics.tsx` ↔ `lab.py → twin_of()` |
| P0-05 | Sandbox executes arbitrary Python with no OS-level isolation | `shadow.py → run_code_safely()` |
| P0-06 | Settings "Save Changes" / "Update Password" / "Save Preferences" do nothing | `Settings.tsx` |

### P1 — Critical (breaks core user journey)

| ID | Issue | Location |
|---|---|---|
| P1-01 | Employee dashboard Skill Overview radar always shows hardcoded demo values | `Basic.tsx → skillData` |
| P1-02 | Analytics Simulation Performance bar chart is hardcoded; never reflects real attempts | `Analytics.tsx → simData` |
| P1-03 | Digital Twin without Gemini key: `verified_rating = self_rating` — validation is meaningless | `twin.py → run_twin_analysis()` |
| P1-04 | Failure Simulator has only 2 scenarios; adding new DB simulations with different slugs silently breaks | `lab.py → CHECKS` dict |
| P1-05 | No email dispatch for activation tokens; onboarding flow broken in production | `auth.py`, `hr.py` |
| P1-06 | AI Assistant returns "not found" when CompanyDocument table is empty (default state) | `assistant.py` |
| P1-07 | `window.prompt()` for blocker reporting is a poor UX and potential XSS vector | `Work.tsx → TaskCard` |
| P1-08 | Manager Portal "Training in Progress" always shows 0 | `Portal.tsx → TeamOverview` |
| P1-09 | `GET /api/twin/me` returns `{skills, evidence}` but Analytics radar maps `problem_solving`, `devops`, etc. — always defaults | `Analytics.tsx` |

### P2 — Important (degrades experience or hackathon scoring)

| ID | Issue | Location |
|---|---|---|
| P2-01 | Daily report summariser is regex-only; LLM hook exists in comment but not wired | `work.py → report()` |
| P2-02 | Org issue analysis is keyword scan over chat history; produces noisy low-quality findings | `hr.py → analyse()` |
| P2-03 | Resume parser only matches 13 hardcoded skill strings against 3 hardcoded roles | `hr.py → SKILLS`, `ROLES` |
| P2-04 | Shadow Legacy Challenges are hardcoded in `lab.py`; `simulation_id: 1` will break if simulation 1 doesn't exist | `lab.py → SHADOW_CHALLENGES` |
| P2-05 | Top-bar search input renders but does nothing | `App.tsx` |
| P2-06 | Analytics date-range filter ("Apply" button) has no effect on any chart | `Analytics.tsx` |
| P2-07 | Employee code generation is not race-safe | `hr.py → approve()` |
| P2-08 | `method: "rule-based summary..."` leaks into API response JSON body | `work.py → report()` |
| P2-09 | No `GET /api/departments` auth guard — exposes org structure publicly | `hr.py` |
| P2-10 | Shadow workspace only supports Python; task type `mcq` and `scenario` have no dedicated UI | `SimulationWorkspace.tsx` |

### P3 — Nice-to-have

| ID | Issue | Location |
|---|---|---|
| P3-01 | `export()` PDF still says "demo data" in title | `hr.py → export()` |
| P3-02 | Activation token has no expiry; old tokens remain valid forever | `auth.py`, `hr.py` |
| P3-03 | `JOIN` for onboarding tasks happens on `user_id` only — no index on that FK | `models.py` |
| P3-04 | Manager Portal doesn't link to individual employee twin view (route exists: `/api/twin/{uid}`) | `Portal.tsx` |
| P3-05 | No loading state shown when Portal tab switches; uses `useLoad` which may flash null | `Portal.tsx` |
| P3-06 | Settings profile fields are `readOnly`; "Save Changes" button gives no feedback | `Settings.tsx` |
| P3-07 | Token stored in `localStorage`; consider HttpOnly cookies | `api.ts` |
| P3-08 | Fallback AI hints in Shadow workspace are generic; not task-specific | `shadow.py → _fallback_hint()` |

---

## 9. Database Schema Assessment

### Tables present (29 total across models.py + shadow_models.py)

`departments`, `users`, `candidates`, `company_documents`, `onboarding_tasks`, `simulations`, `simulation_attempts`, `skill_profiles`, `skill_evidence`, `training_modules`, `employee_training`, `work_tasks`, `daily_reports`, `notifications`, `employee_feedback`, `organizational_issues`, `chat_messages`, `audit_logs`, `contact_messages`, `job_openings`, `shadow_projects`, `shadow_timeline_steps`, `twin_self_assessments`, `twin_verified_skills`, `twin_analyses`, `shadow_simulations`, `shadow_tasks`, `shadow_assignments`, `shadow_submissions`, `shadow_evaluations`, `shadow_test_cases`, `shadow_progress`

### Issues

| Issue | Detail |
|---|---|
| `shadow_projects` vs `shadow_simulations` overlap | Two separate tables represent essentially the same concept; `shadow_projects` is used in `lab.py` while `shadow_simulations` is used in `shadow_models.py` — creates confusion and duplicate data |
| No indexes on FK columns | No explicit `index=True` on any `ForeignKey` column; large table scans likely once data grows |
| `users.manager_id` self-referencing FK is `nullable=True` with no cascade | Deleting a manager leaves orphan `manager_id` values |
| `simulation_attempts.simulation_id` FK references `simulations` (old table) while Shadow Mode uses `shadow_simulations` | Two parallel simulation systems with no link |
| `skill_evidence.delta` can be negative but `skill_profiles.level = min(100, level + delta)` doesn't clamp to 0 | A large negative delta could set `level` below 0 |
| `TwinVerifiedSkill.skills` is a JSON blob storing `[{skill_name, category, self_rating, verified_rating, evidence}]` | No normalization; difficult to query individual skill ratings |
| `ShadowProgress.max_possible_score` set at assignment start but `max_score` per task can vary | May diverge if tasks are edited after assignment |

---

## 10. Summary of Seven Innovation Ideas vs Current State

| Idea | Current state | Gap |
|---|---|---|
| **Project Shadow Mode** | Substantial foundation — workspace, task runner, evaluation, HR admin, AI onboarding flow | Only Python execution; MCQ/scenario tasks have no UI; no hidden test case support surfaced to employee; AI feedback requires Gemini key |
| **Organizational Memory Time Machine** | `assistant.py` is a TF-keyword search over `company_documents`; no graph, no timeline, no citations beyond doc title | Entire concept is unimplemented; needs knowledge graph, vector embeddings or at minimum BM25, decision timeline model, and source-citation UI |
| **New-Hire Digital Twin** | Self-assessment form + Gemini gap analysis + recommended paths + DB persistence | Without Gemini key, verification = self-report; skill levels in `skill_profiles` driven only by simulation passes; no evidence link from Shadow evaluations to twin |
| **Reverse Onboarding Intelligence** | Feedback submission + heuristic org-issue detection + HR review workflow | Analysis is poor-quality keyword scan; no clustering, no conflict detection across documents, no "outdated doc" detection |
| **Adaptive Failure-Rehearsal Agent** | 2 hardcoded scenarios (Docker/Compose); rule-based scoring | No AI-generated scenarios, no progressive hints (only pre-written), no skill-gap targeting, no root-cause explanation |
| **Knowledge Dependency Radar** | Task `blocker` field exists; notification on blocker; manager sees blockers | No dependency graph, no escalation path identification, no visual dependency chain, no cross-task/department analysis |
| **AI Team Collaboration Map** | `users.manager_id` and `users.department_id` fields exist | No org-chart UI, no cross-team dependency map, no "who to contact" feature |

---

## 11. Recommended Immediate Actions (Pre-Hackathon)

1. **Replace `SECRET_KEY`** with `python -c "import secrets; print(secrets.token_hex(32))"` output.
2. **Fix Analytics stat cards** — align field names between `hr.py → analytics()` and `Analytics.tsx`, or add `sessions`/`avg_score` fields to the response.
3. **Fix Analytics Simulation Performance chart** — query `SimulationAttempt` averages per simulation from the DB instead of using `simData`.
4. **Fix Skill Distribution radar** — query `skill_profiles` for the current user and map skill names dynamically.
5. **Remove `Math.random()` from Portal Readiness Score** — either show onboarding percentage (already in analytics endpoint) or fetch twin analysis per employee.
6. **Add `PATCH /api/auth/me` and `POST /api/auth/change-password`** — or disable the Save/Update buttons with a "coming soon" tooltip so they don't appear broken.
7. **Replace `window.prompt()` in Work.tsx** with an inline text input field for blocker reporting.
8. **Seed `company_documents`** — without at least a few documents, the AI Assistant always returns "not found", making the feature appear broken.
9. **Wire `GEMINI_API_KEY`** — most AI innovation features degrade silently without it; ensure it is set in the deployment environment.
10. **Add a note or disable** the sandbox "run code" button in a way that communicates the Python-only constraint.

---

*Report path: `c:\Users\kavan\Downloads\readiness-lab\readiness-lab\.agents\tasks\nexo-audit\audit-report.md`*
