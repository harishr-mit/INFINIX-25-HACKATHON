# Pitch: PlacePrep (5-7 min)

**Problem (one line):** Placement prep is scattered across LeetCode, Codeforces, GitHub, PDFs and WhatsApp, so students can't see what they're weak at.

**Insight:** Students don't need another LeetCode. They need one place that **aggregates** everything and **tells them what to fix**.

## Demo script (about 5 min)

| Time | Click | Say |
|-|-|-|
| 0:00 | Landing `/` | "Connect your handles once. We do the rest." |
| 0:20 | **Try live demo** (`/login/demo`) | "One click, no signup, strong student Aarav." |
| 0:35 | `/dashboard`: readiness ring, heatmap | "One readiness score from six parts: DSA, CP, projects, aptitude, interviews, consistency. One heatmap across every source." |
| 1:05 | `/analytics`: flip tabs (Topics, LeetCode, Codeforces, GitHub, Aptitude, Consistency) | "Every data source has its own analytics. Topic matrix merges LeetCode, Codeforces and built-in solves." |
| 1:50 | Dashboard weekly + estimated trend | "This week vs last, and readiness over time (estimated)." |
| 2:10 | `/companies` > Amazon | "Match percent and exactly which topics are missing for Amazon." |
| 2:30 | `/practice-next` | "Each gap becomes concrete problems." |
| 2:50 | `/coach` > generate plan | "Gemini writes a weekly plan from the student's real stats." |
| 3:15 | `/contests` | "Upcoming contests from public APIs, plus past performance." |
| 3:30 | `/compare`, `/leaderboard` | "Compare against any handle; cohort ranks." |
| 3:50 | `/u/[id]` public profile, `/report` > print PDF | "Shareable portfolio for recruiters, and a one-page report." |
| 4:15 | Switch: `/login/demo?as=weak` (Vikram) | "Same app, weak student: low readiness, long gap list, coach tells him where to start. The tool changes what you do tonight." |

If something is slow, say "live public APIs, cached with fixture fallback" and move on.

## Beyond the brief
- Aggregates LeetCode, Codeforces, GitHub with no signup friction (handle only)
- 7-tab analytics hub, topic matrix, readiness score with estimated trend, weekly delta
- Gemini coach with rule-based fallback
- 12-company gap analysis, practice-next recommender, contest center
- Compare, leaderboard, public profile, printable report
- Built-in judge (4 languages), aptitude, rubric-scored mock interviews, admin cohort view
- Ctrl+K command palette, one-click demo login

## Likely judge questions
- **Data accuracy?** Pulled live from each platform's public API; handle is validated on entry. Readiness is a transparent weighted formula; the trend is labelled "estimated".
- **APIs and rate limits?** All fetches server-side, cached 1 h, 8 s timeout, fixture fallback so users never see an error. LeetCode's API is unofficial; that's the known risk.
- **Privacy?** Only public handles are read; keys are server-only; Supabase RLS per user. The public profile lives at an unguessable /u/<uuid> link and shows no email or CGPA; an explicit opt-in toggle is next on the roadmap.
- **Scaling?** Stateless Next.js on Vercel + Supabase; external calls cached, so load scales with cache, not users. Next: shared cache (Redis) and background sync.
- **Is the code runner safe?** Not yet: it's local and unsandboxed (demo). Production would use Judge0/Docker.
- **Company profiles?** Approximate, from public interview experiences, and labelled that way.
- **What's next?** See slide 6.

## 6-slide outline
1. **Title:** PlacePrep, tagline "One place. One score. What to fix next."
2. **Problem:** scattered prep, no answer to "am I ready?"
3. **Solution:** aggregate + analyze + act (three-box graphic, readiness ring screenshot)
4. **Demo:** live (backup: screenshots in `docs/readme/`)
5. **Architecture:** Next.js 16, Supabase, public APIs with fixtures, Gemini; free tiers
6. **Future:** GitHub push automation, AI mock interviewer, email digests, mobile app, college TPO dashboard
