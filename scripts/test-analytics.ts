// node scripts/test-analytics.ts — assert-based self-check of the pure analytics functions
import assert from "node:assert/strict";
import { streaks, dayKey } from "../src/lib/analytics/streak.ts";
import { progress, planTasks, type Activity, type Goal } from "../src/lib/analytics/goals.ts";
import { computeReadiness, focusNext, percentile, dailySubmissions, type Dataset } from "../src/lib/analytics/readiness.ts";
import { goalPace } from "../src/lib/analytics/goals.ts";
import { deriveSkills } from "../src/lib/analytics/skills.ts";

const today = new Date(2026, 11, 18, 15, 0);
const ago = (n: number, h = 10) => new Date(2026, 11, 18 - n, h, 0).toISOString();

// streak: today + 2 previous days = 3; gap before that
assert.equal(streaks([ago(0), ago(1), ago(2), ago(4)], today).current, 3);
// no activity today yet: streak still alive from yesterday
assert.equal(streaks([ago(1), ago(2)], today).current, 2);
assert.equal(streaks([ago(1), ago(2)], today).doneToday, false);
// broken: last activity 2 days ago -> 0
assert.equal(streaks([ago(2), ago(3)], today).current, 0);
// longest run is kept even when the current one is shorter; several events on one day count once
const s = streaks([ago(0), ago(0, 20), ago(5), ago(6), ago(7), ago(8)], today);
assert.equal(s.current, 1); assert.equal(s.longest, 4);
assert.equal(streaks([], today).current, 0);
assert.equal(dayKey(new Date(2026, 11, 18, 23, 59)), "2026-12-18");

const act: Activity = {
  problems: [{ id: 1, topic_id: 10 }, { id: 2, topic_id: 10 }, { id: 3, topic_id: 20 }],
  submissions: [
    { problem_id: 1, status: "accepted", created_at: ago(3) }, { problem_id: 1, status: "accepted", created_at: ago(2) }, // same problem twice = 1
    { problem_id: 2, status: "wrong", created_at: ago(2) }, { problem_id: 3, status: "accepted", created_at: ago(1) },
    { problem_id: 2, status: "accepted", created_at: ago(30) }, // before the goal existed
  ],
  manual: [{ topic_id: 10, solved_at: ago(1) }],
  attempts: [{ topic_id: 5, score: 8, total: 10, created_at: ago(1) }, { topic_id: 5, score: 6, total: 10, created_at: ago(2) }, { topic_id: 6, score: 1, total: 10, created_at: ago(1) }],
  interviews: [{ status: "completed", at: ago(2) }, { status: "scheduled", at: ago(1) }, { status: "completed", at: ago(40) }],
};
const base = { kind: "target", title: "g", done: false, due_date: null, created_at: ago(5) } as const;
const g = (o: Partial<Goal>): Goal => ({ id: 1, metric: null, topic_id: null, target_value: 10, ...base, ...o });
assert.equal(progress(g({ metric: "problems_solved" }), act).current, 3); // problems 1 and 3 + 1 manual; p2 accepted only before creation
assert.equal(progress(g({ metric: "problems_solved", topic_id: 10 }), act).current, 2); // problem 1 + manual in topic 10
assert.equal(progress(g({ metric: "quiz_accuracy", topic_id: 5 }), act).current, 70); // (8+6)/20
assert.equal(progress(g({ metric: "interviews_done", target_value: 2 }), act).pct, 50);
assert.equal(progress(g({ metric: "problems_solved", target_value: 2 }), act).pct, 100); // capped

const tasks = planTasks([g({ metric: "problems_solved", target_value: 13, due_date: "2026-12-20" }), g({ id: 2, metric: "interviews_done", target_value: 3 }), g({ id: 3, kind: "todo" })], act, () => "Arrays", today);
assert.equal(tasks.length, 2); // todo goals generate nothing
assert.match(tasks[0].title, /^Solve 4 problem/); // remaining 10 over 3 days (due 20th, inclusive) -> ceil(10/3)=4 (progress 3 of 13)
assert.deepEqual(planTasks([g({ metric: "problems_solved", target_value: 3 })], act, () => ""), []); // already met

const sk = deriveSkills({ accepted: Array(9).fill({ language: "python", topic: "Arrays" }).concat([{ language: "cpp", topic: null }]), techStacks: [["React", "Node"], ["React"]] });
assert.equal(sk.find((x) => x.name === "Python")?.level, "Advanced");
assert.equal(sk.find((x) => x.name === "C++")?.level, "Beginner");
assert.equal(sk.find((x) => x.name === "React")?.count, 2);

// ---- readiness
const ds: Dataset = {
  topics: [{ id: 1, slug: "arrays", name: "Arrays", area: "dsa" }, { id: 2, slug: "dp", name: "Dynamic Programming", area: "dsa" }, { id: 3, slug: "quant-percentages", name: "Percentages", area: "aptitude" }, { id: 4, slug: "verbal-synonyms", name: "Synonyms", area: "aptitude" }],
  problems: [{ id: 1, topic_id: 1, difficulty: "easy" }, { id: 2, topic_id: 1, difficulty: "hard" }, { id: 3, topic_id: 2, difficulty: "medium" }],
  submissions: [{ problem_id: 1, status: "accepted", language: "python", created_at: ago(0) }, { problem_id: 2, status: "wrong", language: "python", created_at: ago(0) }],
  manual: [], attempts: [{ topic_id: 3, score: 4, total: 10, created_at: ago(2), time_taken_s: 100 }, { topic_id: 3, score: 8, total: 10, created_at: ago(1), time_taken_s: 200 }],
  interviews: [{ status: "completed", type: "dsa", topics: ["DP"], at: ago(3), rubric: { problem_solving: 4, communication: 4 } }, { status: "scheduled", type: "dsa", topics: ["Arrays"], at: ago(0), rubric: null }],
};
const r = computeReadiness(ds);
const byId = Object.fromEntries(r.topics.map((t) => [t.id, t]));
assert.equal(byId[1].signals.coding, 25); // easy(1) solved of easy+hard(1+3)
assert.equal(byId[1].readiness, 25);
assert.equal(byId[2].signals.interview, 80); // "DP" matches slug dp; rubric mean 4 x20
assert.equal(byId[2].signals.coding, 0);
assert.equal(byId[2].readiness, Math.round((0.4 * 0 + 0.2 * 80) / 0.6)); // weighted mean over present signals only
assert.equal(byId[3].signals.quiz, 60); // mean(40, 80)
assert.equal(byId[4].readiness, 0); assert.equal(byId[4].started, false); assert.equal(byId[4].reason, "Not started");
assert.equal(focusNext(r.topics, 1)[0].id, 4); // unstarted wins the tie at 0 only if lowest; Synonyms = 0, DP = 27
assert.equal(r.overall, Math.round((25 + 27 + 60 + 0) / 4));
assert.equal(dailySubmissions(ds, 3, today).at(-1)!.accepted, 1);
assert.equal(dailySubmissions(ds, 3, today).at(-1)!.other, 1);
assert.equal(percentile(5, [1, 2, 5, 9]), 63); // ahead of 2, tie with 1 -> 2.5/4 = 62.5 -> 63
assert.equal(percentile(5, []), null);
// goal pace: goal created Dec 8, due Dec 28 (period ~20.9 days); "today" Dec 18 15:00 -> 51% elapsed.
// 1 accepted problem + 4 logged solves in topic 1 = 5/10 = 50% progress -> 50 / 50.6 ~ 99 (on pace); no activity -> 0.
const goal: Goal = { id: 9, kind: "target", title: "t", metric: "problems_solved", topic_id: 1, target_value: 10, due_date: "2026-12-28", done: false, created_at: new Date(2026, 11, 8).toISOString() };
const busy = { ...act, problems: [{ id: 1, topic_id: 1 }], submissions: [{ problem_id: 1, status: "accepted", created_at: ago(1) }], manual: Array.from({ length: 4 }, () => ({ topic_id: 1, solved_at: ago(1) })) };
assert.equal(Math.round(goalPace([goal], busy, today).get(1)!), 99);
assert.equal(goalPace([goal], { ...busy, submissions: [], manual: [] }, today).get(1), 0);
assert.equal(goalPace([{ ...goal, due_date: null }], busy, today).size, 0); // no due date -> no pace signal
console.log("analytics: all assertions passed");
