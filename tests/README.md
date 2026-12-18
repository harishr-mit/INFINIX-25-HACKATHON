# Test plan: every feature on `origin/main` @ 567d28a

Branch `testing` (this worktree) = everything pushed so far. Not included: branch `worktree-kanban-goals` (not pushed).

## How to use
1. Setup in this worktree: `npm i`, copy `.env.local` from the main folder, `node --env-file=.env.local scripts/seed.ts`, then `scripts/seed-demo.ts`, apply `supabase/migrations/mock_interview.sql` once, `npm run build && npm start` (judge tests need `RUNNER=local`).
2. Work through one file per area. Fill the **Result** column: `P` pass · `F` fail (+ note) · `-` not run.
3. **Type**: `A` = can be scripted (extend `scripts/smoke.mjs` or write a Node/Playwright check) · `M` = look at it in a browser.
4. Prefer a real browser check with a screenshot for every `M` UI test (user preference).

## Demo accounts (password `demo-pass-123`, domain `@placeprep.demo`)
| Short | Account | Use |
|-|-|-|
| S | aarav | strong student, 14-day streak |
| W | vikram | weak student |
| S2 | diya / sneha / karthik / meera / ananya | second student for cross-user tests |
| P | rohan | pending interviewer application |
| I | priya, arjun | approved interviewers |
| A | admin | admin |
| Anon | (signed out) | |

## Files
| File | Area | Tests |
|-|-|-|
| [00-auth-shell.md](00-auth-shell.md) | Sign-up/in, route guard, sidebar, layout, error pages | 25 |
| [01-profile-settings.md](01-profile-settings.md) | Profile, heatmap, skills, settings | 23 |
| [02-problems-judge.md](02-problems-judge.md) | Problem list, problem page, editor, judge, runner | 41 |
| [03-dsa-log.md](03-dsa-log.md) | DSA topics/roadmaps, manual log, CSV import | 38 |
| [04-aptitude.md](04-aptitude.md) | Quizzes | 20 |
| [05-interviews.md](05-interviews.md) | Request board, accept, score, rate, interviewer application | 36 |
| [06-experiences-feedback.md](06-experiences-feedback.md) | Interview experiences, notes, public feedback link | 36 |
| [07-goals-planner.md](07-goals-planner.md) | Goals, to-dos, planner, streak | 27 |
| [08-projects.md](08-projects.md) | Projects, milestones, GitHub code browser | 30 |
| [09-dashboard-analytics.md](09-dashboard-analytics.md) | Dashboard, widgets, readiness, peers, unit tests | 28 |
| [10-admin-notifications.md](10-admin-notifications.md) | Admin cohort/approvals, notifications | 24 |
| [11-security-nonfunctional.md](11-security-nonfunctional.md) | RLS, data leaks, rate limit, responsive, a11y, perf | 26 |

**Total: 354 tests** (A = scriptable, M = manual browser check).

## Already automated (re-run first)
| Command | Covers |
|-|-|
| `node scripts/test-analytics.ts` | streak, goal progress, planner, readiness, skills, percentile (pure functions) |
| `node --env-file=.env.local scripts/test-runner.ts --templates` | judge in 4 languages + all starter templates |
| `node --env-file=.env.local scripts/smoke.mjs` | page loads, redirect when signed out, judge accept/reject, admin gate |
| `npm run lint` · `npx tsc --noEmit` · `npm run build` | static checks |
| `node scripts/csv-check.ts` | CSV parser/mapping |

Everything else below is not covered by a script today.
