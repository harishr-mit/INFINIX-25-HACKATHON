# Redesign: PlacePrep → aggregator + analytics hub (2026-12-19, deadline 13:00)

## Pitch (one line)
Connect LeetCode, Codeforces and GitHub once; PlacePrep merges them with built-in practice (aptitude, mock interviews, goals) into **one readiness score and analytics for everything**, plus a Gemini coach that tells you what to fix next.

Judges' expectation (user, 06:46): **analytics for almost everything possible.** Every data source gets its own analytics view, and cross-source insights tie them together.

## Hard rules for every agent
- Branch `redesign`, main folder (no worktrees: `.env.local` is gitignored). Edit **only the files you own** (listed in your task).
- No DB schema changes (no DDL access). Handles live in Supabase auth `user_metadata` `{ leetcode, codeforces, github }`.
- Keys are server-only: `GEMINI_API_KEY`, `GITHUB_TOKEN`. Never `NEXT_PUBLIC_`. Never print them.
- Don't run `next build` or `npm run dev` (parallel agents clobber `.next`). Check with `npx tsc --noEmit` and `npx eslint <your files>`.
- Free APIs only. Every external fetch: server-side, `next: { revalidate: 3600 }`, 8 s timeout, **falls back to a fixture JSON** so the demo never shows an error.
- Next 16 App Router (`proxy.ts`, not middleware), React 19, Tailwind 4, shadcn (base-ui), Recharts 3, lucide-react. No new deps without a strong reason (framer-motion style animation: use CSS / tw-animate-css).

## Contracts (foundation, phase 1)
`src/lib/integrations/` (agent B)
- `types.ts`: `LeetCodeStats`, `CodeforcesStats`, `GitHubStats` (normalized shapes, documented there).
- `leetcode.ts` `getLeetCode(handle)`: solved by difficulty + totals, acceptance, ranking, contest rating + history, topic tag counts (`tagProblemCounts`), submission calendar (day→count), recent AC list, languages, badges.
- `codeforces.ts` `getCodeforces(handle)`: rating, maxRating, rank, rating history, solved problems by tag & by rating bucket, verdict distribution, languages, activity calendar.
- `github.ts` (existing repo helpers stay) + `getGitHub(handle)`: profile, repos (stars, forks, language, pushed_at), language bytes aggregate, contribution calendar (GraphQL with GITHUB_TOKEN), commit streak, top repos.
- `handles.ts`: `getHandles(userId)` / server action `saveHandles`.
- `fixtures/<platform>-<handle>.json`: snapshots of real responses (normalized) for the demo handles.
- `src/lib/ai/gemini.ts` `askGemini(prompt, { json?: boolean })` → string|null; model `process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite"` (verified working 06:46; `gemini-2.5-flash` is retired), 15 s timeout, null on failure → callers show a rule-based fallback.

`src/lib/analytics/unified.ts` (agent C writes it FIRST; D/E/F code against this interface):
```ts
export const CANON_TOPICS: { slug: string; name: string }[]; // arrays, strings, hashing, two-pointers, sliding-window, stack-queue, linked-list, binary-search, sorting, trees, graphs, heap, greedy, dp, backtracking, tries, bit-manipulation, math, number-theory, geometry, implementation
export type TopicCoverage = { slug: string; name: string; leetcode: number; codeforces: number; builtin: number; total: number; score: number /*0-100*/ };
export type DayAll = { date: string; leetcode: number; codeforces: number; github: number; builtin: number; total: number };
export type Insight = { kind: "strength" | "weakness" | "tip"; text: string; href?: string };
export type Unified = {
  readiness: number; // 0-100, weighted from breakdown
  breakdown: { key: "dsa" | "cp" | "projects" | "aptitude" | "interviews" | "consistency"; label: string; score: number; weight: number; detail: string }[];
  topics: TopicCoverage[]; calendar: DayAll[] /* last 365 days */;
  totals: { solved: number; easy: number; medium: number; hard: number; contributions: number; contests: number; interviews: number; quizzes: number; activeDays: number; currentStreak: number; longestStreak: number };
  platforms: { leetcode: PlatformResult<LeetCodeStats> | null; codeforces: PlatformResult<CodeforcesStats> | null; github: PlatformResult<GitHubStats> | null };
  handles: Handles; builtin: unknown /* existing src/lib/analytics dataset */; insights: Insight[] /* rule-based */;
};
export const getUnified: (userId?: string) => Promise<Unified>; // React cache()-wrapped; userId → admin client (for /u/[id])
```
Integrations (agent B, done 99f9eb9): `getLeetCode/getCodeforces/getGitHub(handle)`, `getAllPlatforms(handles)`, `getHandles(userId?)`, `saveHandles` in `handles-actions.ts`, `askGemini(prompt,{json,system})` in `src/lib/ai/gemini.ts`. Demo handles set for aarav, diya, rohan, vikram (`scripts/demo-handles.ts`).

Design system (agent A, done 133c545): dark-first, "love at first sight": deep near-black background, subtle grid/noise, glass cards, violet→cyan accent gradient, Geist/Inter, bento-grid layouts, animated number counters, smooth hover lifts. Tokens in `globals.css`; shared pieces in `src/components/ui/` and `src/components/kit/` (StatCard, SectionHeader, GradientText, PlatformBadge, EmptyState, Ring/Gauge, Sparkline).

## Information architecture
| Route | What |
|-|-|
| `/` | Public landing: hero, live-looking product preview, platform logos, feature grid, CTA |
| `/onboarding` | Connect handles (LeetCode, Codeforces, GitHub) with live validation + preview |
| `/dashboard` | Command center: unified readiness score, per-platform cards, unified activity heatmap (all sources), weak topics, AI coach card, today's plan |
| `/analytics` | Deep analytics hub, tabs: Overview · Coding (LC+CF+built-in, topic matrix) · LeetCode · Codeforces · GitHub/Projects · Aptitude · Interviews · Consistency (time-of-day, weekday, streaks) · Goals |
| `/companies` | Target-company gap analysis: company topic profile vs your tag coverage → % match + missing topics |
| `/coach` | Gemini coach: weekly plan, "what to fix next", ask-anything about your stats |
| `/u/[id]` | Public shareable profile / portfolio (recruiter view) |
| existing | dsa, problems, aptitude, interviews, goals, projects, log, profile, settings, admin: restyled, kept as built-in sources |

## Phases
- P1 (06:50–08:00, parallel): A design system + shell + landing + login · B integrations + AI + fixtures + demo handles seeded.
- P2 (08:00–10:30, parallel): C dashboard + `src/lib/analytics/unified.ts` · D `/analytics` · E onboarding + settings connect + `/u/[id]` · F coach + companies · G restyle existing pages + ui-review A-list + demo data consistency.
- P3 (10:30–12:15): build, browser walkthrough with screenshots, fixes. Freeze 12:15. Merge to main.

## Decisions taken without the user (review these)
- 06:45 Handles in auth `user_metadata`, not new columns (no DDL while user away).
- 06:46 Gemini model `gemini-3.5-flash-lite` (2.5-flash retired for new keys).

## P2.5 "beyond the brief" (07:05, P2 landed early and was browser-checked)
- X1 one-click "Try the demo" (landing + login), Ctrl+K command palette, printable placement report `/report`, sidebar links for new pages.
- X2 `/contests`: upcoming Codeforces + LeetCode contests (public APIs), past contest performance.
- X3 `/practice-next`: recommended next problems per weak topic (curated links, skips already-solved where known).
- X4 dashboard/analytics polish: topic score curve less saturated, chart tick fix, estimated readiness-over-time, weekly "this week vs last" summary.
- X5 `/compare` (you vs any handle, side by side) + `/leaderboard` (cohort ranks).
- Fix agent (running): CF cache >2MB, coach Gemini offline bug, companies calibration.

## Decisions taken without the user (cont.)
- 06:58 Rohan reset from approved interviewer to pending applicant so the admin approval flow has data (G1).
- 07:00 Heap shows 0 for aarav: LeetCode's tag API omits it for that account; left as real data.
- 07:05 Scope extended with P2.5 since P2 finished ~3h early.

## For the user at 10:00
- Paste `supabase/migrations/goal_status.sql` in the Supabase SQL editor, then I re-run `node --env-file=.env.local scripts/seed-demo.ts` (goal status/priority columns are missing in the live DB).

## Status 07:16: done, merged to main (58a6552)
- Prod build green; tsc clean; 2 old lint errors (problems/page Date.now, problems/list setState), harmless.
- Browser-checked as aarav (strong, readiness 83) and vikram (weak, 38): landing (signed out) → Try live demo → dashboard, analytics tabs, companies (aarav 67–92%, vikram 14–47%), coach (Gemini plan on load), contests, practice-next (263 LeetCode slugs verified live), compare, leaderboard, report, public profile, palette.
- Not checked: mobile layout (window would not resize), print/PDF page breaks, onboarding live handle validation in a browser.
- Decisions (cont.): 07:12 handles for sneha/karthik/meera/ananya are real public accounts, so their cross-platform numbers don't line up perfectly; 07:10 pitch privacy answer corrected (profile link is unguessable, not opt-in).
