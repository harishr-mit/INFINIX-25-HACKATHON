# 00 Auth, route guard, shell

Code: `src/app/login`, `src/app/auth/callback`, `src/proxy.ts`, `src/components/sidebar.tsx`, `src/app/layout.tsx`, `error.tsx`, `not-found.tsx`, `loading.tsx`

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| AUTH-01 | Anon opens `/dashboard` | Redirect to `/login` | A | |
| AUTH-02 | Anon opens each guarded route (`/dsa /problems /log /aptitude /interviews /projects /goals /profile /settings /notifications /admin`) | All redirect to `/login` | A | |
| AUTH-03 | Anon opens `/login`, `/feedback/<token>`, `/api/feedback/<token>` | Not redirected | A | |
| AUTH-04 | Anon POSTs `/api/run` | Redirected/blocked (no code runs) | A | |
| AUTH-05 | Open `/` signed in | Redirects to `/dashboard` | A | |
| AUTH-06 | Sign up with name, new email, password ≥ 6 | Account created, profile row exists, `full_name` saved, lands in app | M | |
| AUTH-07 | Sign up with an email already registered | Readable error, no crash | M | |
| AUTH-08 | Sign up with password < 6 chars | Rejected with a message | M | |
| AUTH-09 | Sign in with correct email/password | Lands on dashboard | M | |
| AUTH-10 | Sign in with wrong password | Error shown, stays on `/login` | M | |
| AUTH-11 | Sign in with unknown email | Error shown | M | |
| AUTH-12 | Toggle sign-in / sign-up mode on `/login` | Name field only in sign-up mode | M | |
| AUTH-13 | "Continue with Google" with provider disabled | Clear failure, no blank page | M | |
| AUTH-14 | "Continue with Google" with provider enabled | Round-trip through `/auth/callback`, signed in, lands on `/profile` | M | |
| AUTH-15 | `/auth/callback` with no/invalid `code` | Redirects to `/login?error=auth`, no 500 | A | |
| AUTH-16 | Signed-in user opens `/login` | Page renders without sidebar (no crash) | M | |
| AUTH-17 | Sidebar "Sign out" | Session cleared, `/login`; back button does not show data | M | |
| AUTH-18 | Session refresh: leave app idle past token expiry, click a link | Still signed in (proxy refreshes) | M | |
| AUTH-19 | Sidebar items for student | Dashboard, Code, Aptitude, Mock interviews, Projects, Goals & planner, Notifications, Profile, Settings; no Admin | M | |
| AUTH-20 | Sidebar for admin | Extra "Manage → Admin" item | M | |
| AUTH-21 | Active link highlight | Current page highlighted; `/log` and `/problems/*` highlight "Code" | M | |
| AUTH-22 | Unread badge | Badge count equals unread notifications; clears after "Mark all read" | M | |
| AUTH-23 | Mobile width (≤ 768px) | Top bar + hamburger opens/closes drawer; drawer closes after navigating | M | |
| AUTH-24 | `/does-not-exist` | Custom 404 page | M | |
| AUTH-25 | Force a server error (e.g. bad id route with DB down) | `error.tsx` shows, with a retry; no stack trace leaked | M | |
