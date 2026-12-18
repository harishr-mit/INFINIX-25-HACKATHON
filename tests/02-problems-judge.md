# 02 Problems, editor, judge, runner

Code: `src/app/problems/*`, `src/app/api/run/route.ts`, `src/lib/runner/*`, `content/problems.json` (107 problems)
Run with `RUNNER=local`. `mock` cases are marked.

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| PRB-01 | Open `/problems` | 107 problems listed, "x/107 solved" matches submissions | M | |
| PRB-02 | Search box `"two sum"` | Only matching titles, case-insensitive; "N shown" updates | M | |
| PRB-03 | Difficulty filter easy / medium / hard | Only that difficulty | M | |
| PRB-04 | Topic filter | Only that topic | M | |
| PRB-05 | Status filter todo / attempted / solved | Matches ✓ (accepted), ● (only failed attempts), blank | M | |
| PRB-06 | Combine search + difficulty + topic + status | Intersection | M | |
| PRB-07 | No results | "No problems match." and Reset button appears | M | |
| PRB-08 | Reset button | Clears all four filters | M | |
| PRB-09 | Bookmark a problem, reload | Star persists (localStorage); status filter "starred" shows it | M | |
| PRB-10 | Un-bookmark | Star removed | M | |
| PRB-11 | Bookmarks are per browser | Second browser profile shows none (documented shortcut) | M | |
| PRB-12 | "Pick random" | Navigates to a problem within current filter; disabled when 0 shown | M | |
| PRB-13 | "Problem of the day" | Card shown, same problem all day, links correctly | M | |
| PRB-14 | Practice tabs (Problem roadmap / All problems / My solves from other sites) | Switch pages, active tab highlighted | M | |
| PRB-15 | Problem page description tab | Statement, sample input/output, difficulty, topic | M | |
| PRB-16 | `?tab=submissions` | Table of own submissions only (status, language, time), newest first, max 30 | M | |
| PRB-17 | Submissions tab with none | Empty state | M | |
| PRB-18 | `/problems/does-not-exist` | 404 | A | |
| PRB-19 | Editor loads Monaco | Editor visible, starter code present, "Loading editor…" then code | M | |
| PRB-20 | Language switch (Python/JS/Java/C++) | Starter for each language; edits kept per language when switching back | M | |
| PRB-21 | "Reset" restores starter for the current language only | Other languages keep edits | M | |
| PRB-22 | Run with sample input (all 4 langs) | Output shown, "Sample passed" when equal to expected | M | |
| PRB-23 | Edit Testcase input then Run | Uses custom input; no expected comparison, shows "Ran without errors" | M | |
| PRB-24 | Empty testcase box | Falls back to the sample input | A | |
| PRB-25 | Ctrl+Enter / Cmd+Enter | Triggers Run, browser default prevented | M | |
| PRB-26 | Submit correct solution (each of 4 langs) | "Accepted", row in submissions with status `accepted` | A | |
| PRB-27 | Submit wrong answer | "Wrong Answer", first failing case number shown, no hidden input/expected leaked | A | |
| PRB-28 | Submit code with syntax error (Python/JS) | "Runtime Error"/error verdict with stderr | A | |
| PRB-29 | Submit Java/C++ that does not compile | "Compile Error" with compiler output | A | |
| PRB-30 | Submit infinite loop | "Time Limit Exceeded" after ~5 s, server stays responsive | A | |
| PRB-31 | Program prints > 64 KB | Output capped, no memory blow-up | A | |
| PRB-32 | Java class not named `Main` | Compile/run error surfaced | A | |
| PRB-33 | Code > 20,000 chars | HTTP 400 `bad request` | A | |
| PRB-34 | Invalid `language` or `mode` | HTTP 400 | A | |
| PRB-35 | Unknown `slug` | HTTP 404 `no such problem` | A | |
| PRB-36 | Unauthenticated POST `/api/run` | 401 / redirect, nothing executed | A | |
| PRB-37 | Busy state | Spinner text "Running…" / "Judging…", buttons disabled while pending | M | |
| PRB-38 | Network failure during run | "Request failed…" message, UI recovers | M | |
| PRB-39 | `RUNNER=mock` | Run echoes a mock result, Submit always accepted, response `mock:true` | A | |
| PRB-40 | Temp dirs removed after each run | No `run-*` dirs left in OS temp | A | |
| PRB-41 | All 107 problems: reference solution accepted in Python | Content generated from reference solutions is self-consistent (`scripts/test-runner.ts --templates` + extend to all slugs) | A | |
