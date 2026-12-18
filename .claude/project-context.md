# ⏰⏰⏰ HARD DEADLINE: ~4 HOURS TOTAL — ENDS ≈ 2026-12-18 14:20 ⏰⏰⏰
# 🚨 EVERY DECISION MUST FIT THIS LIMIT. CHECK THE CLOCK (hook `Now:`) EVERY PROMPT. 🚨
# 🚨 CUT SCOPE BEFORE MISSING THE DEADLINE. A WORKING DEMO BEATS A HALF-BUILT FEATURE LIST. 🚨

# Project context
<!-- Loads every session: keep it ≤ ~60 lines. Details → architecture.md, decisions.md, docs/. Fill ⚠ by asking the user. -->
Updated: 2026-12-18 09:35
## What & why
- Name: Placement Preparation & Progress Tracking Platform (Infinix Hackathon, Problem D)
- Hierarchy: standalone web app; dictionary level ⚠ (terms undefined in dictionary.md) · parent: none · children:
- Purpose (one line): Centralized platform where students track placement prep (coding, projects, mock interviews, aptitude) and see analytics on what to improve.
- Users/audience: Hackathon judges (demo); target users are students preparing for campus placements.
## Status
- Now: plan written (docs/PLAN.md) · Next: P0 scaffold · Blockers: user setting up Supabase project + keys, Google OAuth (in progress); 4h deadline
## Approach
- Stack: Next.js (App Router) + Supabase (auth incl. Google, Postgres, RLS) + LOCAL code runner (child_process; Judge0 has no free plan) behind a swappable runner interface + Tailwind/shadcn + Recharts; deploy Vercel. FREE TIERS ONLY · Key libs/services:
- How we solve it:
## Commands
| Do | Command |
|-|-|
| setup | |
| run | |
| test (full) | |
| lint/format | |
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
- 10:22 Stack = Next.js + Supabase + Judge0, free tiers only
- 10:22 Scope cut for 4h: build core; seed content via JSON; future-slide AI interviewer, GitHub push, email notifs
## Environment
- OS / runtimes / hardware:
