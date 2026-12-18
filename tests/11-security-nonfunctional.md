# 11 Security, data isolation, non-functional

Code: `supabase/schema.sql`, `supabase/migrations/mock_interview.sql`, `src/proxy.ts`, `src/lib/supabase/*`, `.env.example`

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| SEC-01 | Student reads `problem_tests` via anon key | No rows / permission denied | A | |
| SEC-02 | Student reads `quizzes.answer_key` | Column not readable | A | |
| SEC-03 | Student A selects B's `submissions`, `manual_solves`, `goals`, `planner_tasks`, `projects`, `project_milestones`, `quiz_attempts`, `notifications`, `interview_experiences`, `experience_notes`, `experience_links`, `experience_feedback` | Zero rows each | A | |
| SEC-04 | Student A updates/deletes B's rows in each table above | 0 rows affected | A | |
| SEC-05 | Student updates own `role` / `interviewer_status` | Blocked (cannot self-promote) | A | |
| SEC-06 | Student reads another's `interview_requests` | Only own; open ones visible to approved interviewers only | A | |
| SEC-07 | Interviewer reads `interview_scores` of requests they don't own | Blocked | A | |
| SEC-08 | Admin can read cohort data | Allowed via `is_admin()` | A | |
| SEC-09 | `SUPABASE_SERVICE_ROLE_KEY` not in client bundle / page HTML / network responses | grep `.next/static` and responses: absent | A | |
| SEC-10 | Hidden test cases never in `/api/run` response, even on Wrong Answer | Only case number | A | |
| SEC-11 | XSS: title/notes/details/feedback text with `<script>`, `"><img onerror>` | Rendered as text everywhere | M | |
| SEC-12 | `javascript:` and `data:` URLs in project/log/resume/GitHub/LinkedIn fields | Not rendered as clickable (project/log nulled; profile links must be checked) | M | |
| SEC-13 | `/auth/callback?code=bad&next=https://evil.com` | Always redirects to own origin (`/login?error=auth`); `next` ignored | A | |
| SEC-14 | CSRF on server actions from another origin | Next rejects cross-origin action | A | |
| SEC-15 | Feedback token entropy | 32 random bytes; not derivable from ids | A | |
| SEC-16 | Feedback rate limit map cannot grow unbounded | Cleared past 5000 keys | A | |
| SEC-17 | `.env.local` not in git history; `.env.example` has no real keys | Clean (`git log -p -- .env*`) | A | |
| SEC-18 | Local runner warning | Runs unsandboxed: confirm it is disabled (`RUNNER=mock`) on any public deploy | M | |
| NF-01 | `npm run lint` | 0 errors | A | |
| NF-02 | `npx tsc --noEmit` | 0 errors | A | |
| NF-03 | `npm run build` | Succeeds; no route fails prerender | A | |
| NF-04 | `scripts/smoke.mjs` against prod build | All checks pass | A | |
| NF-05 | Responsive: 360, 768, 1280 px on every page | No overflow or hidden controls | M | |
| NF-06 | Keyboard: tab order, visible focus, Esc/Enter in forms, quiz fully keyboard-operable | Works | M | |
| NF-07 | A11y basics: labels on inputs, `aria-label`s on icon buttons, contrast, `aria-current` on nav | Pass (Lighthouse a11y ≥ 90) | M | |
| NF-08 | Perf: dashboard TTFB with seeded cohort; `/problems` with 107 rows | < 2 s warm, no layout jump | M | |
