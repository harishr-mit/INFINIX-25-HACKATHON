# PlacePrep: your placement prep, in one place

**Infinix Hackathon · Problem D: Placement Preparation & Progress Tracking Platform**

One web app where a student practises coding, aptitude and mock interviews, sets goals, and sees which topics to work on next.

![PlacePrep dashboard](docs/readme/02-dashboard.jpg)

> All screenshots show seeded **demo data** (student "Aarav Sharma"). You can sign in and try the app yourself: see [slide 3](#3--try-it-yourself-demo-accounts).

**Slides:** 1 Problem · 2 Coverage · 3 Demo accounts · 4 Dashboard · 5 Coding analytics · 6 Trends & peers · 7 Code practice · 8 Editor & judge · 9 Import solves · 10 Aptitude · 11 Mock interviews · 12 Goals · 13 Projects · 14 Profile · 15 Admin · 16 Readiness score · 17 Architecture · 18 Stack · 19 Limits · 20 Future · [Appendix: setup](#appendix-setup-and-deployment)

---

## 1 · The problem

**Placement prep is spread across five sites, so students can't see what they're weak at.**

- Coding on LeetCode / GFG, aptitude in PDFs, mock interviews over WhatsApp, goals in a notebook.
- Nobody adds them up, so "Am I ready? What should I study tonight?" has no answer.
- PlacePrep puts all of it in one place and turns it into **a readiness score per topic** and **a ranked "Focus next" list**.

> *Problem statement:* "Develop a centralized platform that tracks preparation activities, monitors performance through analytics and helps students identify areas requiring improvement."

---

## 2 · Every requirement, and where to see it

| Functional requirement (problem statement) | Where in the app | Slide |
|-|-|-|
| Student profile management | `/profile` | 14 |
| DSA problem-solving tracker | `/dsa` (Code), `/problems/[slug]`, `/log` | 7, 8, 9 |
| Topic-wise coding progress | `/dsa/[topic]` roadmaps, dashboard topic chart | 5, 7 |
| Project and technical skill management | `/projects`, skills on `/profile` | 13, 14 |
| Mock interview score tracking | `/interviews`, `/interviews/experiences` | 11 |
| Aptitude performance tracking | `/aptitude` | 10 |
| Personal goal setting | `/goals` | 12 |
| Progress analytics and visual dashboards | `/dashboard`, `/admin` | 4, 5, 6, 15 |

---

## 3 · Try it yourself: demo accounts

**Open the app, sign in with any account below, and try it.** Every account uses the password **`demo-pass-123`**.

| Sign in as | Who they are | What to try |
|-|-|-|
| `aarav@placeprep.demo` | **Strong student**, 14-day streak, most history | Dashboard analytics, goals board, profile heatmap, project code browser, interview feedback |
| `vikram@placeprep.demo` | **Weak student**, little activity | Compare with Aarav: low readiness, long "Focus next" list, peer comparison below average |
| `diya@placeprep.demo` | Good student, steady practice | A second "strong" dataset; solve a problem and watch the dashboard update |
| `rohan@placeprep.demo` | Student with a **pending interviewer application** and a scheduled interview | Interview views; then approve him as the admin |
| `sneha@`, `karthik@`, `meera@`, `ananya@` (all `@placeprep.demo`) | Mid-range students | More cohort data; post a mock-interview request |
| `priya@placeprep.demo` | **Interviewer** (approved) | Interview board: accept a student's request, set the time, score the 5-point rubric |
| `arjun@placeprep.demo` | **Interviewer** (approved) | Same as Priya, so two interviewers share the board |
| `admin@placeprep.demo` | **Admin** | Cohort table with branch / year filters; approve or revoke interviewers |

**A 5-minute tour across accounts**

1. **Aarav:** open the dashboard, then *Code → Arrays*, solve a problem and press **Submit**. Problems solved and readiness go up.
2. **Aarav:** take a 10-question aptitude quiz. The aptitude trend gets a new point.
3. **Vikram:** sign in and look at the same dashboard. The weak topics are different, and so is the peer comparison.
4. **Priya:** open *Mock interviews*, accept a request from the board and score it. The student gets a notification.
5. **Admin:** see the whole cohort, filter by branch, and approve Rohan's interviewer application.

> These are shared demo accounts: other judges may be signed in at the same time. Changes you make are visible to them. To start from fresh data, run `seed-demo.ts` (see the appendix).

---

## 4 · Dashboard: what to do next

**One screen answers "how ready am I, and what should I do next?"**

![Dashboard overview](docs/readme/02-dashboard.jpg)

- **Placement readiness /100**, split into DSA and aptitude.
- **Focus next:** your 5 weakest topics across coding and aptitude, with the reason ("No problems solved yet").
- **Practice streak** and **today's plan** from the planner.
- Widget groups (Overview, Coding, Trends, Peers) can be switched on and off.

---

## 5 · Coding analytics

**How much, how well, and in which language you practise.**

![Coding analytics](docs/readme/03-coding-analytics.jpg)

- Problems solved (built-in + logged elsewhere), acceptance rate, top language.
- Submissions per day for the last 14 days, accepted vs not accepted.
- **Topic-wise progress:** % of each topic's roadmap solved. Empty bars are the gaps.
- Every chart has a "View data" table with the exact numbers.

---

## 6 · Interview & aptitude trends, peer comparison

**Is the student improving, and how do they compare with the cohort?**

![Trends](docs/readme/04-trends.jpg)

- Aptitude accuracy over time, interview score over time, rubric radar (5 criteria), and a 10-category feedback chart from interviewers.

![Peer comparison](docs/readme/05-peers.jpg)

- **Peer comparison:** readiness, problems solved, quiz accuracy and streak against the cohort average. Anonymous aggregates only, so no other student's data is shown.

---

## 7 · Code practice: topic roadmaps

**107 problems in 11 topics, each topic an ordered roadmap.**

![Code topics](docs/readme/06-code-topics.jpg)

![Arrays roadmap](docs/readme/07-roadmap.jpg)

- Topics: Arrays, Strings, Hashing, Binary Search, DP, Stacks & Queues, Two Pointers, Sliding Window, Greedy, Math & Bits, Sorting & Intervals.
- Each roadmap goes easy → hard, a green dot marks a solved problem, and you can start at any step.
- The topic progress bar counts problems logged from other sites too ("+1 logged").

---

## 8 · Built-in editor and judge

**Solve in the browser in Python, JavaScript, Java or C++, judged on hidden test cases.**

![Editor with a passing run](docs/readme/08-editor-run.jpg)

- Monaco editor (the editor inside VS Code) with starter code that already reads input and prints output, so students write only the logic.
- **Run** checks the sample; **Submit** runs the hidden tests and records the verdict (accepted / wrong / error / time limit).
- Hidden tests are read on the server with a service key and **never reach the browser**.
- Expected outputs are generated from reference solutions, not written by hand.

---

## 9 · Already solving on LeetCode? Import it

**Solves from other sites count toward progress too.**

![Import solves](docs/readme/09-import.jpg)

- Add one by one (title, link, platform, topic, difficulty) or **import a CSV**: a LeetCode export or any spreadsheet.
- Logged solves feed the dashboard, topic progress and goals.

---

## 10 · Aptitude: timed quizzes

**9 topics in Quantitative, Logical and Verbal, plus a 15-question mock test.**

![Aptitude topics](docs/readme/10-aptitude.jpg)

![Quiz in progress](docs/readme/11-quiz.jpg)

- One question at a time, a countdown timer, and a question map that shows which are answered.
- Scored **on the server**: answers are never sent to the browser.
- Accuracy and time per topic feed the dashboard and readiness score.

---

## 11 · Mock interviews and scores

**Students get scored by real people, and the scores become trends.**

![Interview board, interviewer view](docs/readme/17-interview-board.jpg)

- **Peer interview board** (`/interviews`): a student posts a request; an approved interviewer (final-year student or alumnus) accepts it, sets a time and a Meet link, and scores a **5-criterion rubric**. The student rates the interviewer, and both get in-app notifications.
- **Outside interviews** (`/interviews/experiences`, shown below): log a company interview, then send the interviewer a **private one-time feedback link**. They score 10 categories without needing an account.
- Students apply to become interviewers; an admin approves them.

![Interview feedback](docs/readme/12-interview-feedback.jpg)

---

## 12 · Goals board and daily planner

**Goals that track themselves, on a Jira-style board.**

![Goals board](docs/readme/13-goals-board.jpg)

- **Measurable goals** ("Solve 18 problems", "Reach 80% in aptitude") update automatically from activity and move across columns on their own.
- **To-dos** are dragged between To do / In progress / Done, with priority and due-date badges (overdue, due today, due soon).
- **Today's plan** is generated from your goals, and a **streak** counts any submission, solve, quiz or interview.

---

## 13 · Projects and skills

**Show what you've built, not just what you've solved.**

![Project code browser](docs/readme/15-project-code.jpg)

- Projects with status (idea / active / completed), tech stack, milestones and a GitHub link.
- A **Code tab** shows the linked repo's files, stars, releases and contributors (public GitHub API).
- Skills are **derived from activity**: accepted solutions per language plus project stacks give Beginner / Intermediate / Advanced.

---

## 14 · Student profile

**A profile that proves practice, not just lists it.**

![Profile](docs/readme/14-profile.jpg)

- A GitHub-style **activity heatmap** of practice over the last year.
- Personal, education and target role / company fields, plus links (GitHub, LinkedIn, resume), with a profile-completeness meter.
- Skill levels per language and technology.

---

## 15 · Admin: the whole cohort

**Placement cells see who needs help.**

![Admin cohort table](docs/readme/16-admin.jpg)

- Cohort size, average readiness, students active in the last 7 days.
- **Weakest topics across the cohort**, to plan group sessions.
- Per-student table (readiness, solved, quiz %, interviews, streak) with branch / year filters.
- Approve, reject or revoke interviewer access.

---

## 16 · How the readiness score works

**Every topic is scored from the signals it has, and the lowest 5 become "Focus next".**

| Signal | Weight |
|-|-|
| Coding solve rate in the topic (weighted by difficulty) | 0.4 |
| Recent quiz accuracy | 0.3 |
| Interview rubric score (×20) | 0.2 |
| Goal pace | 0.1 |

- A topic is scored only on the signals it actually has, so a topic with no interviews isn't marked down for that.
- Overall readiness = mean of topic readiness. The functions are pure and covered by assertion tests (`scripts/test-analytics.ts`).

---

## 17 · Architecture

```
Browser --> Next.js 16 (App Router: server components + server actions)
              |-- src/proxy.ts             session refresh; signed-out users go to /login
              |-- src/lib/supabase/        browser / server / service-role clients
              |-- src/lib/runner/          code runner interface: local.ts (child_process) | mock.ts
              |-- src/lib/analytics/       pure functions: streak, goal progress, readiness, skills
              |-- src/app/api/run          Run / Submit: hidden tests read with the service role
              +--> Supabase: Auth + Postgres with row-level security (supabase/schema.sql)
content/*.json  --scripts/seed.ts-->  problems, tests, quizzes, interview question templates
```

- **Security by default:** every table has row-level security. Hidden tests and quiz answers can't be read by signed-in clients.
- **Swappable judge:** one runner interface; the local runner for the demo, a mock on Vercel, Judge0 / Docker later.

---

## 18 · Tech stack, and why

| Layer | Choice | Why |
|-|-|-|
| App | Next.js 16 (App Router, TypeScript) | UI and backend in one codebase; server actions instead of a separate API |
| Auth + DB | Supabase (email + Google sign-in, Postgres, RLS) | Auth and a secured database without writing a backend |
| Judge | Local `child_process` runner | No free hosted judge exists (Judge0 has no free plan) |
| UI | Tailwind + shadcn/ui, Recharts, Monaco | Accessible components and charts fast |
| Hosting | Vercel | Free tier; on Vercel the judge is a mock |

Free tiers only. Built in a hackathon window.

---

## 19 · Honest limits

- **The local judge runs submitted code on the host without a sandbox.** Fine for a laptop demo, but it must be swapped for Judge0 / Docker before public use.
- On Vercel, code execution is a **mock** (Submit always passes), so the live demo runs from the laptop.
- Quiz time is measured in the browser: fine for practice, not for graded exams.
- Cohort queries read up to 1000 rows per table (Supabase API limit).
- Google sign-in needs the provider enabled in Supabase; email sign-in always works.

---

## 20 · What's next

- **AI interviewer** for practice when no human interviewer is free.
- **GitHub OAuth:** contribution stats, and auto-push of accepted solutions to a repo.
- **Email notifications** and calendar invites for interviews.
- **Hosted, sandboxed judge** (Judge0 / Docker).
- **Content-management UI** for admins (content is seeded from JSON today).
- Automatic interviewer eligibility based on readiness.

**Thank you!**

---

## Appendix: setup and deployment

<details>
<summary>For developers: install, seed, run, test, deploy</summary>

Requirements in full: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) · Build plan: [docs/PLAN.md](docs/PLAN.md)

Needs Node 22.18+ (scripts run TypeScript directly) and Python 3. For the Java / C++ judge, the machine that runs the demo also needs JDK 21 and g++.

| Do | Command |
|-|-|
| Set up | `npm install`; copy `.env.example` to `.env.local` and fill in the Supabase keys; paste `supabase/schema.sql` into the Supabase SQL editor (once); turn off "Confirm email" in Supabase Auth |
| Load content + demo data | `node --env-file=.env.local scripts/seed.ts`, then `node --env-file=.env.local scripts/seed-demo.ts` (safe to re-run; resets the demo accounts) |
| Run (development) | `npm run dev` |
| Run (demo) | `npm run build && npm start`, on the laptop that has the language runtimes |
| Regenerate content | `python scripts/gen_content.py` and `python scripts/gen_quizzes.py`, then seed again |
| Test | `node scripts/test-analytics.ts` (assertions) · `node --env-file=.env.local scripts/test-runner.ts --templates` (judge in all 4 languages + all 428 starter templates; 0 broken on 2026-12-18) · `node --env-file=.env.local scripts/smoke.mjs` (every page, judge, admin; set `BASE_URL=https://...` for a deployed URL) · `npm run lint` · `npx tsc --noEmit` |

**Demo accounts** are created by `seed-demo.ts` (list on [slide 3](#3--try-it-yourself-demo-accounts)). **Change or delete them before any public use.**

**Deploying to Vercel** (optional; code execution is disabled there)

1. Import the GitHub repo in Vercel and set the env vars from `.env.example`, with `RUNNER=mock`.
2. In Supabase Auth, add the Vercel URL and `https://<your-url>/auth/callback` to the redirect URLs.
3. For Google sign-in, create a Google Cloud OAuth client (Web) with the Supabase callback URL, then put the client ID and secret in Supabase Auth → Providers → Google.
4. Run `BASE_URL=https://<your-url> node --env-file=.env.local scripts/smoke.mjs`.

**Secrets** live only in `.env.local` (git-ignored). The service-role key never reaches the browser.

</details>
