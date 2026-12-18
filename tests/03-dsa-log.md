# 03 DSA topics, roadmaps, manual log, CSV import

Code: `src/app/dsa/*`, `src/app/log/*`, `src/lib/csv.ts`, `src/lib/dsa.ts`, `scripts/csv-check.ts`

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| DSA-01 | `/dsa` topic list | Each topic shows `done/total` and progress bar | M | |
| DSA-02 | Header counts | "x/y built-in solved · n logged elsewhere" match data | M | |
| DSA-03 | Solve a problem (accepted) then reload `/dsa` | Topic count +1, bar moves | M | |
| DSA-04 | Failed submission only | Topic count unchanged | M | |
| DSA-05 | Same problem accepted twice | Counted once | A | |
| DSA-06 | Manual solve with topic | Shows `(+n logged)` on that topic | M | |
| DSA-07 | `/dsa/<topic>` roadmap | Vertical steps ordered by `roadmap_step`, dots green when solved | M | |
| DSA-08 | Click any step (not only the next) | Opens that problem (jump anywhere) | M | |
| DSA-09 | `/dsa/bad-slug` | 404 | A | |
| LOG-01 | Add manual solve with title only | Row appears, today's date, nothing else required | M | |
| LOG-02 | Add with all fields | Link, platform, topic, difficulty shown | M | |
| LOG-03 | Add with empty title | Not added (required) | M | |
| LOG-04 | URL field non-http | Browser blocks; server action also nulls non-http links | A | |
| LOG-05 | Edit a row (title, url, platform, topic, difficulty) | Saved after reload | M | |
| LOG-06 | Edit date | `solved_at` changes to chosen day | M | |
| LOG-07 | Edit without changing date | Stored timestamp untouched | A | |
| LOG-08 | Delete (confirm dialog) → OK / Cancel | OK removes row; Cancel keeps it | M | |
| LOG-09 | Edit/delete another user's row via crafted request | No change (user_id filter + RLS) | A | |
| LOG-10 | Log shows max 50, newest first | Order and cap correct | M | |
| LOG-11 | Empty log | "Nothing logged yet." | M | |
| LOG-12 | New log entry updates dashboard + heatmap + streak | Reflected after revalidate | M | |
| CSV-01 | Upload LeetCode-style CSV | Headers auto-mapped (title/url/difficulty/topic/date/status) | M | |
| CSV-02 | Manually change a column mapping | Preview uses new mapping | M | |
| CSV-03 | Default platform field | Applied to rows without a platform | M | |
| CSV-04 | Import result message | `added`, `duplicates`, `noTopic` counts correct | M | |
| CSV-05 | Re-import same file | All rows reported as duplicates, 0 added | A | |
| CSV-06 | Duplicate detection by URL (trailing slash, case) | Treated as same | A | |
| CSV-07 | Duplicate detection by title+platform when no URL | Treated as same | A | |
| CSV-08 | Status column present | Only Accepted/Solved/AC/ok/yes/true/done/1 rows imported | A | |
| CSV-09 | Difficulty `Easy/E/hard/H/x` | easy/easy/hard/hard/null | A | |
| CSV-10 | Date as ISO, unix seconds, unix ms, `"12/03/2025"`, garbage, future date | Valid ones parsed; garbage/future ignored (default now) | A | |
| CSV-11 | Topic tags `"Array, Hash Table"` | First matching tag maps to a DSA topic; unmatched counted in `noTopic` | A | |
| CSV-12 | CSV edge cases: BOM, CRLF, quoted commas, `""` escapes, quoted newline, blank lines | Parsed per RFC 4180 (`scripts/csv-check.ts`) | A | |
| CSV-13 | > 2000 rows | Error "Max 2000 rows per import", nothing inserted | A | |
| CSV-14 | 1200 rows | Inserted in chunks of 500, all added | A | |
| CSV-15 | Not signed in (call action directly) | `Not signed in` error | A | |
| CSV-16 | Non-CSV / empty file | Friendly error, no crash | M | |
| CSV-17 | Row with javascript: URL | Stored as null (never rendered as link) | A | |
