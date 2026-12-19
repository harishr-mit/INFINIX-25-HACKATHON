# PlacePrep: your placement prep, in one place

**Infinix Hackathon · Problem D: Placement Preparation & Progress Tracking Platform**

Connect LeetCode, Codeforces and GitHub once; PlacePrep merges them with built-in practice (DSA editor, aptitude quizzes, mock interviews, goals, projects) into **one readiness score and analytics for everything**, then a Gemini coach and company gap analysis tell the student what to fix next. Free tiers only.

**[Try the live demo](/login/demo)** (one click, signs in as the strong demo student; `/login/demo?as=weak` for the weak one)

![PlacePrep dashboard](docs/readme/02-dashboard.jpg)

> Screenshots and demo accounts use seeded demo data.

## Features

**Aggregation** (free public APIs, server-side, cached 1 h, fixture fallback so the demo never errors)
- LeetCode, Codeforces and GitHub stats from just a handle; live validation on `/onboarding` and `/settings`
- Upcoming Codeforces / LeetCode / CodeChef contests

**Analytics for everything**
- `/dashboard`: unified readiness score, per-platform cards, one activity heatmap across all sources, weak topics, weekly this-week vs last-week
- `/analytics`: 7 tabs (Overview, Topics, LeetCode, Codeforces, GitHub & projects, Aptitude & interviews, Consistency)
- Topic matrix across LeetCode + Codeforces + built-in solves; readiness score (6 weighted parts) with an *estimated* month-by-month trend

**Act on it**
- `/coach`: Gemini AI coach (weekly plan, what to fix next, ask about your stats); rule-based fallback when offline
- `/companies`: gap analysis vs 12 company profiles (match %, missing topics)
- `/practice-next`: curated next problems per weak topic
- `/contests`: contest center

**Built-in practice**
- `/dsa`, `/problems/[slug]`: Monaco editor + online judge (Python, JS, Java, C++), topic roadmaps, `/log` for problems solved elsewhere
- `/aptitude`: timed quizzes with accuracy/time per area
- `/interviews`: peer mock interviews with 1-5 rubric scoring, interviewer approval, interview experiences
- `/goals` (measurable targets + planner), `/projects` (milestones, code browser), `/profile`

**Social and sharing**
- `/u/[id]` public profile, `/compare` (you vs any handle), `/leaderboard`, `/report` printable placement report

**Admin**: `/admin` cohort analytics (branch/year filters), approve/revoke interviewers.

## Requirements coverage

| Functional requirement | Routes |
|-|-|
| Student profile management | `/profile`, `/onboarding`, `/settings`, `/u/[id]` |
| DSA problem-solving tracker | `/dsa`, `/problems/[slug]`, `/log`, plus synced LeetCode/Codeforces |
| Topic-wise coding progress | `/dsa/[topic]`, `/analytics?tab=topics`, `/dashboard` |
| Project and technical skill management | `/projects`, `/projects/[id]`, skills on `/profile`, `/analytics?tab=github` |
| Mock interview score tracking | `/interviews`, `/interviews/[id]`, `/analytics?tab=practice` |
| Aptitude performance tracking | `/aptitude`, `/aptitude/[quiz]`, `/analytics?tab=practice` |
| Personal goal setting | `/goals` |
| Progress analytics and visual dashboards | `/dashboard`, `/analytics`, `/report`, `/admin` |

## Architecture

```mermaid
flowchart LR
  B[Browser] --> N[Next.js 16 App Router + React 19]
  N --> S[(Supabase: auth, Postgres, RLS)]
  N --> I[Integrations: LeetCode, Codeforces, GitHub, contests]
  I -.timeout / error.-> F[Fixture JSON]
  N --> G[Gemini coach]
  N --> R[Code runner: local child_process or mock]
  S & I --> U[unified.ts: readiness, topics, insights]
  U --> N
```

Next.js 16 + Supabase + Tailwind 4/shadcn + Recharts, free tiers only. Handles live in auth `user_metadata`. Keys are server-only. Details: [docs/REDESIGN.md](docs/REDESIGN.md), [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md), [docs/PLAN.md](docs/PLAN.md).

## Getting started

Needs Node 22.18+ (scripts run TypeScript directly) and Python 3 (JDK 21 / g++ for the Java / C++ judge).

1. `npm install`
2. `cp .env.example .env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY` (coach; optional, falls back to rules), `GEMINI_MODEL` (optional)
   - `GITHUB_TOKEN` (optional, enables the contribution calendar)
   - `DEMO_EMAIL` / `DEMO_PASSWORD` (optional; default to the seeded demo account)
   - `RUNNER=local` (or `mock` on Vercel), plus `PYTHON_BIN`, `NODE_BIN`, `JAVA_HOME`, `GPP_BIN` if not on PATH
3. In the Supabase SQL editor run `supabase/schema.sql`, then `supabase/migrations/*.sql`; turn off "Confirm email" in Auth.
4. Seed, in order:
   ```
   node --env-file=.env.local scripts/seed.ts          # problems, quizzes, content
   node --env-file=.env.local scripts/seed-demo.ts     # demo students, interviewers, ~90 days of history
   node --env-file=.env.local scripts/seed-handles.ts  # LeetCode/Codeforces/GitHub handles for demo users
   ```
5. `npm run build && npm start` (dev: `npm run dev`). Checks: `npm run lint`, `npx tsc --noEmit`, `node --env-file=.env.local scripts/smoke.mjs`.

## Demo accounts

Password for all: `demo-pass-123` (seeded by `seed-demo.ts`; change or delete before any public use).

| Account | Role |
|-|-|
| `aarav@placeprep.demo` | Strong student, most history |
| `vikram@placeprep.demo` | Weak student, for contrast |
| `diya@`, `rohan@`, `sneha@`, `karthik@`, `meera@`, `ananya@` | Other students (rohan: pending interviewer applicant) |
| `priya@`, `arjun@` | Approved interviewers |
| `admin@placeprep.demo` | Admin cohort dashboard |

## Limitations

- The local code runner is **unsandboxed** (demo only); Vercel runs `RUNNER=mock`, so no execution there.
- The LeetCode API is unofficial and can break; we fall back to fixture snapshots (demo handles only).
- Company profiles are approximate, from public interview experiences, not official data.
- The readiness trend is an estimate reconstructed from dated activity.

## Deploying to Vercel (optional)

Set the `.env.example` vars with `RUNNER=mock`; add the Vercel URL and `/auth/callback` to Supabase redirect URLs; for Google sign-in add a Google OAuth client in Supabase Auth providers. Secrets live only in `.env.local` (git-ignored).
