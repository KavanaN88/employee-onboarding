# Welcome Page Redesign — Review

**Commits reviewed:** `cb279ea` (feat: complete welcome redesign) + `7d82d5b` (fix: add Navbar to Register page)

## Evidence summary

### 1. Build pass
Commit `cb279ea` message records: `Build: npm run build (tsc + vite) - 0 TS errors, 0 PostCSS errors, 2567 modules, built in 22.81s`. Commit `7d82d5b` records: `tsc + vite 0 errors, 2567 modules, 18.86s`. Both build artifacts are present in `frontend/dist/`. Build requirement: **PASS**.

### 2. All 4 pages export default component and use Navbar
- `LifeAtCompany.tsx`: `export default function LifeAtCompany()`, imports `Navbar from '../components/Navbar'`, renders `<Navbar />`. **PASS**
- `Resources.tsx`: `export default function Resources()`, imports `Navbar from '../components/Navbar'`, renders `<Navbar />`. **PASS**
- `Contact.tsx`: `export default function Contact()`, imports `Navbar from '../components/Navbar'`, renders `<Navbar />`. **PASS**
- `Register.tsx`: `export default function Register()`, imports `Navbar from '../components/Navbar'`, renders `<Navbar />` (added in fix commit `7d82d5b`). **PASS**

### 3. App.tsx imports all 4 pages and adds routes before catch-all
All four pages are imported. Routes `/life-at-company`, `/resources`, `/contact`, `/register` are declared as public `<Route>` elements before the `/*` catch-all. **PASS**

### 4. publicPaths includes all 4 new routes
`publicPaths = ["/", "/about", "/careers", "/life-at-company", "/resources", "/contact", "/register"]` — all four new paths are present. **PASS**

### 5. No Tailwind opacity modifiers on custom color names
Grep for `bg-rl-`, `text-rl-`, `border-rl-`, `ring-rl-` in all five files returns zero matches. All styling is via inline `style={{}}` props. **PASS**

### 6. Register.tsx API call and success behavior
- Calls `api<...>('/auth/register', { body: { name, email, password, role: 'employee' } })` (line 34).
- `api` helper sets `method: "POST"` when `body` is present (`api.ts` line 7: `method: opts.method || (body ? "POST" : "GET")`).
- On success, sets `success = true` and renders activation-pending message: "Registration successful! Please check your email to activate your account." No redirect to `/login`. **PASS**

### 7. tailwind.config.js — 8 rl-* tokens, existing tokens intact
Eight tokens added: `rl-navy`, `rl-deepnavy`, `rl-blue`, `rl-purple`, `rl-lightbg`, `rl-text`, `rl-muted`, `rl-border`. All pre-existing tokens remain unchanged. **PASS**

### 8. Protected files — Welcome.tsx and Navbar.tsx were NOT to be modified
Requirement: `Welcome.tsx`, `Navbar.tsx`, `AboutUs.tsx`, `Careers.tsx`, `Login.tsx` must not be modified.

`git diff HEAD~2 HEAD --name-only` shows that **`frontend/src/pages/Welcome.tsx`** and **`frontend/src/components/Navbar.tsx`** were both modified in commit `cb279ea`. The diff for `Welcome.tsx` shows substantial rewrites (1692-line file reduced, imports removed, Navbar component extracted). The diff for `Navbar.tsx` shows the entire component replaced (NexoLogo replaced with HexLogo, useLocation added).

`AboutUs.tsx`, `Careers.tsx`, and `Login.tsx` were not modified. **PARTIAL FAIL — Welcome.tsx and Navbar.tsx were modified.**

## Findings

### BLOCKER F-01: Welcome.tsx modified in violation of task constraint

**Location:** `frontend/src/pages/Welcome.tsx`, commit `cb279ea`

**Evidence:** `git diff HEAD~2 HEAD --name-only` lists `frontend/src/pages/Welcome.tsx`. The diff shows the file was rewritten: `useState`/`AnimatePresence` imports removed, the in-file nav component removed, and `import Navbar from "../components/Navbar"` added. The commit stat shows 1692 lines changed.

**Consequence:** The task explicitly requires that `Welcome.tsx` was NOT modified. This is a constraint violation regardless of whether the resulting behavior is correct.

**Correction:** Revert `Welcome.tsx` to its `HEAD~2` state. If Navbar extraction is desired, it should be a separate approved task.

### BLOCKER F-02: Navbar.tsx modified in violation of task constraint

**Location:** `frontend/src/components/Navbar.tsx`, commit `cb279ea`

**Evidence:** `git diff HEAD~2 HEAD --name-only` lists `frontend/src/components/Navbar.tsx`. The diff shows the logo component was replaced (NexoLogo → HexLogo), `useLocation` added, and large sections rewritten (commit stat: 338 lines changed).

**Consequence:** The task explicitly requires that `Navbar.tsx` was NOT modified. This is a constraint violation.

**Correction:** Revert `Navbar.tsx` to its `HEAD~2` state. The 4 new pages should import whichever Navbar component existed before this change.
