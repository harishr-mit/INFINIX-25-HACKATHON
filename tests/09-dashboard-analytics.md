# 09 Dashboard, widgets, readiness, peers, analytics

Code: `src/app/dashboard/page.tsx`, `src/components/{widget-toggles,charts,chart-card}.tsx`, `src/lib/analytics/*`
Weights: coding 0.4 · quiz 0.3 · interview rubric×20 0.2 · goal pace 0.1 (weighted mean of the signals a topic has).

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| DASH-01 | S (strong) opens `/dashboard` | All widget groups render with data, no console errors | M | |
| DASH-02 | W (weak) vs S | Lower readiness, different "Focus next" list | M | |
| DASH-03 | Brand-new account | Empty states in every widget, no NaN/Infinity, no crash | M | |
| DASH-04 | Admin opens `/dashboard` | Redirects to `/admin` | A | |
| DASH-05 | Readiness score per topic | 0–100, matches `computeReadiness` for the same data | A | |
| DASH-06 | Topic with only one signal (e.g. only quiz) | Uses that signal alone, not diluted by missing ones | A | |
| DASH-07 | "Focus next" | Exactly the 5 lowest-readiness topics, ordered ascending | M | |
| DASH-08 | Streak card | Matches STRK-01 | M | |
| DASH-09 | Today's plan | Tasks of today with done count `x/y` | M | |
| DASH-10 | Coding analytics: solved by difficulty, by topic, submissions per day chart | Numbers match DB counts | M | |
| DASH-11 | Interview analytics: rubric averages and trend | Match completed interviews | M | |
| DASH-12 | External feedback chart (from feedback links) | Per-category averages, 0 when none | M | |
| DASH-13 | Aptitude area accuracy + quiz trend | Match attempts | M | |
| DASH-14 | Peer comparison | Shows own value vs cohort average/percentile for readiness, solved, quiz accuracy, streak | M | |
| DASH-15 | Peer comparison with no other students | No divide-by-zero | A | |
| DASH-16 | Peer data exposes no names or rows | Page HTML has aggregates only | A | |
| DASH-17 | Widget toggles: hide each group | Group disappears; chip shows ○ | M | |
| DASH-18 | Toggle state persists across reload and across tabs | localStorage + storage event sync | M | |
| DASH-19 | Toggle all off, then on | Page recovers | M | |
| DASH-20 | First visit | All groups shown (server render = all) with no hydration warning | M | |
| DASH-21 | Charts resize at mobile width | No horizontal scroll | M | |
| DASH-22 | Add data (solve, quiz, log entry) then reload dashboard | Updated numbers | M | |
| ANA-01 | `node scripts/test-analytics.ts` | All assertions pass | A | |
| ANA-02 | `percentile` with ties/empty cohort | Defined, within 0–100 | A | |
| ANA-03 | `dailySubmissions` / `lastDays` boundaries (DST, month end) | Correct day buckets | A | |
| ANA-04 | `deriveSkills` levels at thresholds | Level steps at documented counts | A | |
| ANA-05 | `loadRaw` with > 1000 rows | Known limit (Supabase page cap): verify behaviour and note | A | |
| ANA-06 | `dayKey` uses local day | 23:59 stays same day | A | |
