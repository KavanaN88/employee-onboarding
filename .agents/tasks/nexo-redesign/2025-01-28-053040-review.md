# NEXO Corporate Website Redesign

The existing "Intelligent Employee Readiness Lab" single-page app has been restructured into a public-facing NEXO corporate website with an authentication-gated interior. The public side is a single-page scroll site (`Welcome.tsx`) with nine sections; authenticated users are routed through `AuthenticatedShell` under `/dashboard` and `/*`. All NEXO color tokens are added to Tailwind config alongside the 13 original tokens. The build passed with 0 TypeScript errors and 0 PostCSS errors per the commit message.

**Watch for:** The authenticated shell's internal navigation is state-based, not URL-based — browser back/forward and deep-linking are broken for all interior pages (**confirmed**). The Platform/Readiness Lab section has no navbar scroll-link and is unreachable by keyboard navigation (**confirmed**).

**Verdict**: APPROVED

---

## High-level view

The router is wired correctly: `BrowserRouter` wraps `App` in `main.tsx`, and `App` uses `Routes`/`Route` without a redundant wrapper. The routes `/` and `/login` render without the sidebar shell; all other paths route through `AuthenticatedShell` gated by token presence. Post-login navigation uses `useNavigate` to push to `/dashboard`, and sign-out redirects to `/`.

The authenticated shell's internal navigation is entirely state-based (`const [page, setPage] = useState("home")`). The URL stays fixed while the displayed page changes, so the browser back button, direct URL entry like `/analytics`, and shareable links for interior pages all fail. The `/*` route renders the shell's default `"home"` page for any unrecognized path, so deep links silently fall back to Dashboard instead of 404ing.

The Navbar's scroll-link list covers six sections but the page contains seven content sections — the `PlatformSection` with `id="platform"` sits between Careers and Resources on the page but has no entry in the nav links array and no link in the footer Navigation column. It is only reachable by scrolling.

No NEXO color token appears in any `className` attribute. `Welcome.tsx` uses inline `style={{}}` and `rgba()` throughout, satisfying the opacity-modifier prohibition. All 13 existing tokens and all 8 NEXO tokens are present in `tailwind.config.js`.

---

<details>
<summary>Issues (2)</summary>

1. **Internal navigation not URL-based** — The authenticated shell tracks the active page with `useState("home")`, not URL routes. Browser back/forward, deep-linking, and URL sharing for interior pages (Dashboard, Lab, Work, Shadow, Portal, Analytics, Settings) all break. The `/*` wildcard silently renders the Dashboard for any unrecognized path. Each shell page should map to its own route, or at minimum the state should sync with the URL.

2. **Platform section unreachable from navbar** — The Navbar's `navLinks` array has six entries (`hero`, `about`, `careers`, `life`, `resources`, `contact`) and omits `platform`. The `PlatformSection` (Intelligent Employee Readiness Lab) is not reachable by navbar or footer navigation — only by scrolling past Careers. Add a "Platform" or "Readiness Lab" link to the navbar array.

</details>

<details>
<summary>Details</summary>

## State-based routing inside the authenticated shell

`AuthenticatedShell` renders a `renderPage()` switch on a `page` string from `useState`. Every sidebar click calls `setPage(key)` and the URL never changes. A user on the Analytics page has the same URL as one on the Dashboard. The route `/*` renders `AuthenticatedShell` with its default `page` of `"home"`, so `/analytics` typed directly shows the Dashboard without an error. Browser back exits the app rather than returning to the previous interior page.

## Platform section missing from navbar

`Navbar` builds its link list from:

```ts
const navLinks = [
  { label: "Home",         href: "hero" },
  { label: "About Us",     href: "about" },
  { label: "Careers",      href: "careers" },
  { label: "Life at NEXO", href: "life" },
  { label: "Resources",    href: "resources" },
  { label: "Contact",      href: "contact" },
];
```

`PlatformSection` renders with `id="platform"` between Careers and Resources, but no link in this array points to it. The footer's Navigation column (`hero`, `about`, `life`, `resources`) also omits it. The section is only reachable by scrolling past Careers.

</details>

---

<details>
<summary>File map</summary>

- `frontend/src/pages/Welcome.tsx` — New file: full NEXO public-facing site with 9 sections, default export
- `frontend/tailwind.config.js` — Added 8 NEXO color tokens, all 13 existing tokens retained
- `frontend/src/App.tsx` — Restructured: Routes/Route/Navigate added, AuthenticatedShell extracted, public routes for `/` and `/login`, protected catch-all
- `frontend/src/main.tsx` — Added BrowserRouter wrapper

Full diff: `git show e11292fc`

</details>
