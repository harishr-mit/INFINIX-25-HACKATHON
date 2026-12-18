# 07 Goals, to-dos, planner, streak

Code: `src/app/goals/*` (incl. `board.tsx`, `badges.tsx`), `supabase/migrations/goal_status.sql`, `src/lib/analytics/goals.ts`, `src/lib/analytics/streak.ts`. Unit logic is covered by `scripts/test-analytics.ts`.

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| GOAL-01 | Add target goal: metric `problems_solved`, target 10, optional topic and due date | Appears with progress `0/10` | M | |
| GOAL-02 | Add target with metric `quiz_accuracy` and `interviews_done` | Each tracked from its own source | M | |
| GOAL-03 | Target with no title / target ≤ 0 / bad metric | Not added | A | |
| GOAL-04 | Add to-do goal (no metric) | Card appears in the To do column | M | |
| GOAL-05 | Title > 200 chars | Truncated | A | |
| GOAL-06 | Problems goal counts only solves after the goal's creation | Earlier solves excluded | A | |
| GOAL-07 | Problems goal with topic | Counts only that topic's accepted problems + manual solves | A | |
| GOAL-08 | Same problem accepted twice | Counts once | A | |
| GOAL-09 | Quiz-accuracy goal progress | Accuracy % of attempts since creation vs target | A | |
| GOAL-10 | Progress reaches target | Shown complete (100%), bar capped at 100 | M | |
| GOAL-11 | Edit goal (title, metric, target, topic, due) | Saved; to-do edit cannot set metric | M | |
| GOAL-12 | Move a to-do with the ←/→ arrows (replaces the old done checkbox) | Card changes column and persists after reload | M | |
| GOAL-13 | Delete goal | Removed (confirm if present) | M | |
| GOAL-14 | Act on another user's goal (crafted id) | No change (RLS) | A | |
| GOAL-15 | Drag a to-do between the 3 columns | Card moves, counts in column headers update, persists | M | |
| GOAL-16 | Arrows at the edges | ← disabled in To do, → disabled in Done | M | |
| GOAL-17 | Measurable goal card | Not draggable, shows "auto-tracked", no arrows | M | |
| GOAL-18 | Auto-placement of measurable goals | 0 progress → To do; > 0 → In progress; ≥ 100% → Done | A | |
| GOAL-19 | `moveGoal` with bad status, a measurable goal id, or another user's id | No change | A | |
| GOAL-20 | Move to Done / to In progress / to To do | `done` = true / false / false | A | |
| GOAL-21 | Priority default and null | New goal without priority = medium; null shows "Medium" | A | |
| GOAL-22 | Card order | Sorted high → medium → low | M | |
| GOAL-23 | Priority badge colours and edit | High red, medium amber, low grey; edit form changes it | M | |
| GOAL-24 | DueBadge: past due | "Overdue Nd" (red) | A | |
| GOAL-25 | DueBadge: today / in 1–3 days / later / none | "Due today" / "Due in Nd" (amber) / "Due <date>" (grey) / nothing | A | |
| GOAL-26 | DueBadge on a finished card | Plain date, never "overdue" | A | |
| GOAL-27 | Timezone edge: `/goals` uses local `dayKey`, `/projects/[id]` milestone overdue uses UTC `toISOString().slice(0,10)` | Run with TZ=Asia/Kolkata at 00:30 local: goals and projects must agree on "today" (expected mismatch on projects: record as finding) | A | |
| GOAL-28 | Migration missing (no `status`/`priority` columns) | Goal still saves without priority; "In progress" collapses into To do; page does not crash | A | |
| GOAL-29 | Migration backfill | Existing goals get `status` from `done`; `priority` default medium | A | |
| GOAL-30 | Add to-do with due date + priority from the form | Card shows both badges | M | |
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
