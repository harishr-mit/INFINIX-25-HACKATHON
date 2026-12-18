# 07 Goals, to-dos, planner, streak

Code: `src/app/goals/*`, `src/lib/analytics/goals.ts`, `src/lib/analytics/streak.ts`. Unit logic is covered by `scripts/test-analytics.ts`.

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| GOAL-01 | Add target goal: metric `problems_solved`, target 10, optional topic and due date | Appears with progress `0/10` | M | |
| GOAL-02 | Add target with metric `quiz_accuracy` and `interviews_done` | Each tracked from its own source | M | |
| GOAL-03 | Target with no title / target ≤ 0 / bad metric | Not added | A | |
| GOAL-04 | Add to-do goal (no metric) | Plain checkbox item | M | |
| GOAL-05 | Title > 200 chars | Truncated | A | |
| GOAL-06 | Problems goal counts only solves after the goal's creation | Earlier solves excluded | A | |
| GOAL-07 | Problems goal with topic | Counts only that topic's accepted problems + manual solves | A | |
| GOAL-08 | Same problem accepted twice | Counts once | A | |
| GOAL-09 | Quiz-accuracy goal progress | Accuracy % of attempts since creation vs target | A | |
| GOAL-10 | Progress reaches target | Shown complete (100%), bar capped at 100 | M | |
| GOAL-11 | Edit goal (title, metric, target, topic, due) | Saved; to-do edit cannot set metric | M | |
| GOAL-12 | Toggle goal done / undone | State flips, persists | M | |
| GOAL-13 | Delete goal | Removed (confirm if present) | M | |
| GOAL-14 | Act on another user's goal (crafted id) | No change (RLS) | A | |
| PLAN-01 | Add manual task | Appears under today | M | |
| PLAN-02 | Empty task title | Not added | A | |
| PLAN-03 | Toggle task done / undone | Persists | M | |
| PLAN-04 | Edit task title | Saved | M | |
| PLAN-05 | Delete task | Removed | M | |
| PLAN-06 | "Generate plan" with active target goals | One task per unfinished target goal with a sensible daily amount | M | |
| PLAN-07 | Press Generate twice | No duplicates (skips goals that already have a task today) | A | |
| PLAN-08 | Generate with finished goals or only to-dos | Nothing added for them (rows with `done` NULL still count as active) | A | |
| PLAN-09 | Generate with no goals | No error, no tasks | M | |
| PLAN-10 | Task date is the user's local day | Task created near midnight lands on the right day | A | |
| STRK-01 | Streak widget for S (14-day) | Current 14, longest ≥ 14 | M | |
| STRK-02 | Activity today vs none yet today | `doneToday` true/false; streak still alive from yesterday | A | |
| STRK-03 | Gap of ≥ 2 days | Current streak 0 | A | |
