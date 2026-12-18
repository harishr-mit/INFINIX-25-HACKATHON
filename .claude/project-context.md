# ⏰⏰⏰ HARD DEADLINE: ~4 HOURS TOTAL — ENDS ≈ 2026-12-18 14:20 ⏰⏰⏰
# 🚨 EVERY DECISION MUST FIT THIS LIMIT. CHECK THE CLOCK (hook `Now:`) EVERY PROMPT. 🚨
# 🚨 CUT SCOPE BEFORE MISSING THE DEADLINE. A WORKING DEMO BEATS A HALF-BUILT FEATURE LIST. 🚨

# Project context
<!-- Loads every session: keep it ≤ ~60 lines. Details → architecture.md, decisions.md, docs/. Fill ⚠ by asking the user. -->
Updated: 2026-12-18 11:15
## What & why
- Name: Placement Preparation & Progress Tracking Platform (Infinix Hackathon, Problem D)
- Hierarchy: standalone web app; dictionary level ⚠ (terms undefined in dictionary.md) · parent: none · children:
- Purpose (one line): Centralized platform where students track placement prep (coding, projects, mock interviews, aptitude) and see analytics on what to improve.
- Users/audience: Hackathon judges (demo); target users are students preparing for campus placements.
## Status
- Now: P5 done (12:00): /goals (streak, planner, measurable goals auto-tracked, to-dos), /projects (milestones + derived skills), src/lib/analytics (streak/goals/skills, tested), demo goals/projects/tasks seeded · Next: P6 dashboard + admin on user approval · Blockers: Vercel/GitHub deploy + Google OAuth (user-owned); 4h deadline
## Approach
- Stack: Next.js (App Router) + Supabase (auth incl. Google, Postgres, RLS) + LOCAL code runner (child_process; Judge0 has no free plan) behind a swappable runner interface + Tailwind/shadcn + Recharts; deploy Vercel. FREE TIERS ONLY · Key libs/services: @supabase/ssr 0.12 + supabase-js 2.120, Next 16.5 (`proxy.ts`, not middleware), shadcn, recharts, monaco.
- How we solve it: code runs via `src/lib/runner/` (`local.ts` child_process, `mock.ts`); demo runs from the laptop (`npm run build && npm start`); Vercel = skeleton/mock only. Local runner is unsandboxed (demo only).
## Commands
| Do | Command |
|-|-|
| setup | `npm i`, copy `.env.example` → `.env.local`, run `supabase/schema.sql` in Supabase SQL editor |
| run | `npm run dev` (demo: `npm run build && npm start`) |
| test (full) | |
| lint/format | `npm run lint`, `npx tsc --noEmit` |
## Layout (top level only)
- docs/ → REQUIREMENTS.md (scope + tiers, source of truth), PLAN.md (stack, schema, routes, phases) — tracked in git
- .claude/docs/ → UI reference screenshots (takeUforward), local only
## Rules
- Do:
- Don't:
- Done means (beyond tests passing):
## Problem statement (verbatim)
Students preparing for campus placements often struggle to monitor their progress across coding practice, technical projects and mock interviews. Develop a centralized platform that tracks preparation activities, monitors performance through analytics and helps students identify areas requiring improvement.
Functional requirements: student profile management, DSA problem-solving tracker, topic-wise coding progress, project and technical skill management, mock interview score tracking, aptitude performance tracking, personal goal setting, progress analytics and visual dashboards.
## Key decisions (one line each; full text in decisions.md)
- 10:22 Stack = Next.js + Supabase, free tiers only
- 10:50 Code runner = LOCAL child_process (Judge0 has no free plan); Vercel uses mock; demo from laptop
- 10:22 Scope cut for 4h: build core; seed content via JSON; future-slide AI interviewer, GitHub push, email notifs
## Environment
- OS / runtimes / hardware: Windows 11 · Python 3.14.6 (`python`) · Node 26.4 · JDK 21 (C:/dev/jdk-21, javac OK) · g++ MinGW 6.3 (`-std=c++17` compiles; old, avoid newer STL). Env vars in .env.local: RUNNER=local, PYTHON_BIN, NODE_BIN, JAVA_HOME, GPP_BIN.
