# Requirements: Placement Preparation & Progress Tracking Platform

Infinix Hackathon, Problem D. **Build window: 4 hours (ends ≈ 2026-12-18 14:20).**

## Problem statement
Students preparing for campus placements often struggle to monitor their progress across coding practice, technical projects and mock interviews. Develop a centralized platform that tracks preparation activities, monitors performance through analytics and helps students identify areas requiring improvement.

Functional requirements given: student profile management, DSA problem-solving tracker, topic-wise coding progress, project and technical skill management, mock interview score tracking, aptitude performance tracking, personal goal setting, progress analytics and visual dashboards.

## Decided requirements
Tier: **B** = build for real · **S** = seeded/stubbed for the demo · **F** = future (pitch slide only).

| ID | Requirement | Tier |
|-|-|-|
| R1 | Profile: email+password and Google sign-in; fields: name, college, branch, year, CGPA, target roles/companies, resume link, GitHub, LinkedIn | B |
| R2 | DSA tracker: built-in problems with an online judge + manual log of problems solved elsewhere | B |
| R3 | Topic-wise progress: topic tags + an authored roadmap per topic (students can jump to any step). Weak areas = cross-module readiness score per topic + ranked "Focus next" list | B |
| R4 | Projects (title, description, tech stack, GitHub link, status, milestones) and skills auto-derived from activity | B (milestones cut first if late) |
| R5 | Mock interviews: student posts a request card on a public board; an approved interviewer accepts it, sets a slot and pastes a Meet/Zoom link; scores with a fixed 1–5 rubric (problem solving, communication, code quality, technical depth, confidence) using template questions + their own; student rates the interviewer | B · AI interviewer = F |
| R6 | Aptitude: built-in timed MCQ quizzes (Quantitative / Logical / Verbal), auto-scored; accuracy + time per topic | B |
| R7 | Goals: measurable targets (auto-tracked) + free-text to-dos; full daily planner built from goals; daily streak | B |
| R8 | Dashboard with toggleable widget groups: Overview (readiness, focus next, streak, today's plan), Coding analytics, Interview + aptitude trends, Peer comparison | B (peer comparison cut first if late) |
| R9 | Admin: cohort dashboard (filter by branch/year), approve/revoke interviewers | B · content-management UI = S (content seeded from JSON) |
| R10 | Built-in judge: Python, JavaScript, Java, C++; ~100 problems. Runs locally on the demo laptop (no free hosted judge) | B with 20–30 problems · hosted Judge0/Docker + 100 problems = F |
| R11 | GitHub: profile link | S · OAuth stats + auto-push of accepted solutions = F |
| R12 | Interviewer role: admin approves applicants | B · auto-eligibility by readiness threshold = F |
| R13 | Notifications on interview accept/schedule/score | In-app = B · email = F |

## Constraints
- Free tiers only (Supabase, Vercel, Google OAuth). Code runs on the local machine for the demo.
- Audience: hackathon judges. The demo must look full: seed demo students, interviewers and history.
