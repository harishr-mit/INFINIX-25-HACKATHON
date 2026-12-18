# Decisions
<!-- Append-only. Add a one-liner to project-context "Key decisions". Superseded → new D, mark old "superseded by Dn". -->
<!-- - D1 · YYYY-MM-DD HH:MM · <decision> · why: · rejected: · by: user | agent (user OK) -->
- 2026-12-18 10:22 · Stack: Next.js + Supabase + Judge0 (RapidAPI) + Tailwind/shadcn + Recharts, Vercel; free tiers only. Why: auth/DB/Google login without writing a backend; fits 4h deadline.
- 2026-12-18 10:22 · 4h scope cut. BUILD: auth (email+Google), profile, judge ~20-30 problems, topic roadmaps, aptitude quizzes, interview board + rubric, goals + planner + streak, toggleable dashboard, admin cohort view. SEED: problems/quizzes/roadmaps from JSON (no admin CMS), in-app notifications only, GitHub = profile link. FUTURE SLIDE: AI interviewer, GitHub push, email notifs, peer thresholds, 100 problems.
- 2026-12-18 10:50 · Code runner = local child_process on demo laptop (Python 3.14, Node 26, JDK 21 at C:/dev/jdk-21, MinGW g++ 6.3). Why: Judge0 RapidAPI has no free plan (Basic $0.0017/use); user chose local. Vercel uses mock; demo runs from laptop.
- 2026-12-18 10:52 · .claude/ is committed to the (private) repo so the teammate gets context; overrides the global local-only rule for this project. settings.local.json stays ignored.
- 2026-12-18 10:54 · CLAUDE.md also committed for the teammate. Its @~/.claude/project-rules.md import only resolves on Jack's PC.
