# ⏰⏰⏰ HARD DEADLINE: ~4 HOURS TOTAL — ENDS ≈ 2026-12-18 14:20 ⏰⏰⏰
# 🚨 EVERY DECISION MUST FIT THIS LIMIT. CHECK THE CLOCK (hook `Now:`) EVERY PROMPT. 🚨
# 🚨 CUT SCOPE BEFORE MISSING THE DEADLINE. A WORKING DEMO BEATS A HALF-BUILT FEATURE LIST. 🚨

# Placement Preparation & Progress Tracking Platform

> For humans. Agent notes live in `.claude/` (local only).

## What and why
Infinix Hackathon, Problem D. Students preparing for campus placements struggle to monitor progress across coding practice, projects and mock interviews. This web app centralizes tracking and uses analytics and dashboards to show where to improve. Audience: hackathon judges; target users are students.

## Context
Standalone web app, built in a 4-hour hackathon window. Status: all planned features (requirements R1-R13 in [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)) are built; see "Not built" below for what is deliberately left for later.

## What it does
| Area | Where | Notes |
|-|-|-|
| Sign-up / sign-in, profile | `/login`, `/profile` | email + password, Google button (needs the Google provider enabled in Supabase) |
| DSA tracker | `/dsa`, `/dsa/[topic]`, `/problems/[slug]`, `/log` | 24 problems in 6 topics with a Monaco editor and a judge for Python, JavaScript, Java and C++; roadmap per topic; manual log for problems solved elsewhere |
| Aptitude | `/aptitude` | 9 topics (Quantitative, Logical, Verbal) + a mixed mock test, timed, scored on the server |
| Mock interviews | `/interviews`, `/notifications` | student posts a request, an approved interviewer accepts and schedules it, scores a 5-criterion rubric, the student rates the interviewer; in-app notifications |
| Goals and planner | `/goals` | measurable goals tracked automatically, to-dos, daily planner generated from goals, practice streak |
| Projects and skills | `/projects` | projects with milestones; skills derived from activity |
| Dashboard | `/dashboard` | readiness score per topic, "Focus next", coding / interview / aptitude analytics, peer comparison; widget groups can be switched on and off |
| Admin | `/admin` | cohort table with branch / year filters, interviewer approvals |

## Architecture
```
Browser --> Next.js 16 (App Router, server components + server actions)
              |-- src/proxy.ts             session refresh, redirects signed-out users to /login
              |-- src/lib/supabase/        browser / server / service-role clients
              |-- src/lib/runner/          code runner interface: local.ts (child_process) | mock.ts
              |-- src/lib/analytics/       pure functions: streak, goal progress, readiness, skills (unit-tested)
              |-- src/app/api/run          Run / Submit: hidden tests are read with the service role, never sent to the client
              +--> Supabase: Auth + Postgres with row-level security (supabase/schema.sql)
content/*.json  --scripts/seed.ts-->  problems, tests, quizzes, interview question templates
```
Readiness per topic = weighted mean of the signals the topic has: coding solve rate (0.4, weighted by difficulty), recent quiz accuracy (0.3), interview rubric x20 (0.2), goal pace (0.1). "Focus next" = the 5 lowest.

## Tech stack
Next.js (App Router, TypeScript) · Supabase (auth incl. Google, Postgres + RLS) · local code runner for the demo (swappable for Judge0/Docker) · Tailwind + shadcn/ui · Recharts · Vercel. Free tiers only; chosen to ship auth, DB and code execution without writing a backend in a 4-hour build.

Requirements: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) · Plan: [docs/PLAN.md](docs/PLAN.md)

## Getting started
Needs Node 22.18+ (scripts run TypeScript directly), Python 3, and for the Java / C++ judge a JDK 21 and g++ on the machine that runs the demo.

| Do | Command |
|-|-|
| Set up | `npm install`, copy `.env.example` to `.env.local` and fill the Supabase keys, paste `supabase/schema.sql` into the Supabase SQL editor (once), turn off "Confirm email" in Supabase Auth |
| Load content + demo data | `node --env-file=.env.local scripts/seed.ts` then `node --env-file=.env.local scripts/seed-demo.ts` (safe to re-run; resets demo accounts) |
| Run (development) | `npm run dev` |
| Run (demo) | `npm run build && npm start`, on the laptop that has the language runtimes |
| Regenerate content | `python scripts/gen_content.py` and `python scripts/gen_quizzes.py`, then seed again (expected outputs come from reference solutions, never hand-written) |
| Test | `node scripts/test-analytics.ts` (assertions) · `node --env-file=.env.local scripts/test-runner.ts --templates` (judge in all 4 languages + all 96 starter templates) · `node --env-file=.env.local scripts/smoke.mjs` (every page, judge, admin; `BASE_URL=https://... ` for a deployed URL) · `npm run lint` · `npx tsc --noEmit` |

### Demo accounts (created by `seed-demo.ts`, password `demo-pass-123`)
- Students: `aarav@placeprep.demo` (strong, 14-day streak), `vikram@placeprep.demo` (weak), `diya@`, `rohan@` (pending interviewer application), `sneha@`, `karthik@`, `meera@`, `ananya@` (all `@placeprep.demo`)
- Interviewers: `priya@placeprep.demo`, `arjun@placeprep.demo`
- Admin: `admin@placeprep.demo`

Change or delete these accounts before any public use.

### Deploying to Vercel (optional; code execution is disabled there)
1. Import the GitHub repo in Vercel; set the env vars from `.env.example` with `RUNNER=mock`.
2. In Supabase Auth, add the Vercel URL and `https://<your-url>/auth/callback` to the redirect URLs.
3. For Google sign-in: Google Cloud OAuth client (Web) with the Supabase callback URL, then client ID / secret in Supabase Auth -> Providers -> Google.
4. `BASE_URL=https://<your-url> node --env-file=.env.local scripts/smoke.mjs`.
On Vercel the judge is a mock (Submit always reports accepted), so run the live demo from the laptop.

## Important notes
- **The local runner executes untrusted code on the host without a sandbox.** It is for the local demo only. Before any public use, swap `src/lib/runner/local.ts` for Judge0 or Docker behind the same interface.
- Secrets live only in `.env.local` (git-ignored). The service-role key never reaches the browser; hidden test cases and quiz answers are unreadable by signed-in clients (row-level security and column grants in `supabase/schema.sql`).
- Quiz time is measured in the browser and clamped to the time limit (fine for practice, not for graded use).
- Cohort queries read up to 1000 rows per table (Supabase API limit); page them before using a large cohort.
- The Google sign-in button needs the provider enabled in Supabase; email sign-in works without it.

## Not built (future)
AI interviewer, GitHub OAuth stats and auto-push of accepted solutions, email notifications, hosted Judge0 / Docker judge, ~100 problems (24 shipped), content-management UI for admins (content is seeded from JSON), automatic interviewer eligibility by readiness.
