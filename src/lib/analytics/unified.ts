import { cache } from "react";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { getAllPlatforms, getHandles, type CodeforcesStats, type GitHubStats, type Handles, type LeetCodeStats, type PlatformResult } from "@/lib/integrations";
import { forUser, loadRaw } from "./load";
import { aptitudeAreas, interviewSummary } from "./readiness";
import { dayKey, lastDays, streaks } from "./streak";
import { CANON_TOPICS, CF_TAG_WEIGHT, canonTopic, mergeTagCounts, topicScore } from "./topics";

export { CANON_TOPICS };
export type TopicCoverage = { slug: string; name: string; leetcode: number; codeforces: number; builtin: number; total: number; score: number };
export type DayAll = { date: string; leetcode: number; codeforces: number; github: number; builtin: number; total: number };
export type Insight = { kind: "strength" | "weakness" | "tip"; text: string; href?: string };
export type Builtin = ReturnType<typeof forUser> & { projects: { tech_stack: string[] | null; status: string | null }[] };
export type Unified = {
  readiness: number;
  breakdown: { key: "dsa" | "cp" | "projects" | "aptitude" | "interviews" | "consistency"; label: string; score: number; weight: number; detail: string }[];
  topics: TopicCoverage[]; calendar: DayAll[];
  totals: { solved: number; easy: number; medium: number; hard: number; contributions: number; contests: number; interviews: number; quizzes: number; activeDays: number; currentStreak: number; longestStreak: number };
  platforms: { leetcode: PlatformResult<LeetCodeStats> | null; codeforces: PlatformResult<CodeforcesStats> | null; github: PlatformResult<GitHubStats> | null };
  handles: Handles; builtin: Builtin; insights: Insight[];
  /** ESTIMATED readiness at each month end (activity-driven parts recomputed from calendars, rating history and dated quizzes/interviews). Last point = current readiness. */
  readinessTrend: { month: string; readiness: number }[];
  /** Last 7 days vs the 7 before. */
  weekly: { thisWeek: WeekStats; lastWeek: WeekStats };
};
export type WeekStats = { solves: number; activeDays: number; contributions: number; quizzes: number; quizAccuracy: number | null; interviews: number };

const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const sat = (x: number, k: number) => 100 * (1 - Math.exp(-Math.max(0, x) / k)); // saturating curve, 0 -> 0
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const CORE = ["arrays", "strings", "hashing", "binary-search", "trees", "graphs", "dp", "greedy"];

type ScoreIn = {
  wTotal: number; breadth: number; cf: { rating: number | null; contests: number; solved: number } | null; lcRating: number | null;
  gh: { repos: number; stars: number; langs: number } | null; contribs: number; nb: number;
  quizzes: number; qAcc: number; ivCount: number; ivAvg: number; act90: number; streak: number;
};
/** The six 0-100 scores (unrounded), shared by the live breakdown and the estimated monthly trend so they cannot drift apart. */
function scoreParts(i: ScoreIn, dsaHas: boolean) {
  const dsa = dsaHas ? 0.8 * sat(i.wTotal, 1000) + 0.2 * (100 * i.breadth) / CANON_TOPICS.length : 0;
  const cp = i.cf
    ? i.cf.rating ? 0.7 * clamp(((i.cf.rating - 800) / 1600) * 100) + 0.3 * clamp((i.cf.contests / 30) * 100) : sat(i.cf.solved, 60)
    : i.lcRating ? clamp(((i.lcRating - 1200) / 1000) * 100) * 0.8 : 0;
  const ghScore = i.gh ? 0.35 * sat(i.contribs, 1000) + 0.25 * sat(i.gh.repos, 15) + 0.15 * sat(i.gh.stars, 60) + 0.25 * clamp((i.gh.langs / 10) * 100) : 0;
  const bp = sat(i.nb, 3);
  const projects = i.gh && i.nb ? 0.7 * ghScore + 0.3 * bp : i.gh ? ghScore : bp;
  const aptitude = i.quizzes ? i.qAcc * (0.5 + 0.5 * Math.min(1, i.quizzes / 8)) : 0;
  const interviews = i.ivCount ? clamp(i.ivAvg * 20) * (0.6 + 0.4 * Math.min(1, i.ivCount / 3)) : 0;
  const consistency = 0.6 * clamp((i.act90 / 60) * 100) + 0.4 * clamp((i.streak / 30) * 100);
  return { dsa, cp, projects, aptitude, interviews, consistency };
}
const WEIGHT = { dsa: 0.28, cp: 0.14, projects: 0.14, aptitude: 0.14, interviews: 0.12, consistency: 0.18 };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

async function load(userId?: string) {
  const sb = userId ? createAdmin() : await createClient();
  const uid = userId ?? (await sb.auth.getUser()).data.user?.id;
  const [handles, raw, projects] = await Promise.all([
    getHandles(userId).catch((): Handles => ({})),
    uid ? loadRaw(sb, uid).catch(() => null) : null,
    uid ? Promise.resolve(sb.from("projects").select("tech_stack, status").eq("user_id", uid)).then((r) => (r.data ?? []) as Builtin["projects"]).catch(() => []) : [],
  ]);
  const empty = { topics: [], problems: [], quizTopic: new Map(), subs: [], manual: [], attempts: [], ivs: [], goals: [], profiles: [] } as unknown as Awaited<ReturnType<typeof loadRaw>>;
  const builtin: Builtin = { ...forUser(raw ?? empty, uid ?? ""), projects };
  const platforms = await getAllPlatforms(handles).catch(() => ({ leetcode: null, codeforces: null, github: null }));
  return { handles, builtin, platforms };
}

function buildTopics(p: Unified["platforms"], b: Builtin) {
  const rows = new Map(CANON_TOPICS.map((t) => [t.slug, { ...t, leetcode: 0, codeforces: 0, builtin: 0, total: 0, score: 0 }]));
  const add = (tag: string, k: "leetcode" | "codeforces" | "builtin", n: number) => { const c = canonTopic(tag); if (c) rows.get(c)![k] += n; };
  const merged = (tags: { tag: string; n: number }[], w: number) => {
    const by = new Map<string, number[]>();
    tags.forEach(({ tag, n }) => { const c = canonTopic(tag); if (c) by.set(c, [...(by.get(c) ?? []), n]); });
    return [...by].map(([c, ns]) => [c, Math.round(mergeTagCounts(ns) * w)] as const);
  };
  merged(p.leetcode?.data.tags.map((t) => ({ tag: t.slug, n: t.solved })) ?? [], 1).forEach(([c, n]) => { rows.get(c)!.leetcode = n; });
  merged(p.codeforces?.data.solvedByTag.map((t) => ({ tag: t.tag, n: t.solved })) ?? [], CF_TAG_WEIGHT).forEach(([c, n]) => { rows.get(c)!.codeforces = n; });
  const { ds } = b;
  const solved = new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id));
  const topicOf = new Map(ds.topics.map((t) => [t.id, t]));
  const addTopic = (id: number | null, n: number) => { const t = id == null ? null : topicOf.get(id); if (t && t.area === "dsa") add(canonTopic(t.slug) ? t.slug : t.name, "builtin", n); };
  ds.problems.filter((x) => solved.has(x.id)).forEach((x) => addTopic(x.topic_id, 1));
  ds.manual.forEach((m) => addTopic(m.topic_id, 1));
  return [...rows.values()].map((r) => { const total = r.leetcode + r.codeforces + r.builtin; return { ...r, total, score: topicScore(total) }; });
}

function buildCalendar(p: Unified["platforms"], b: Builtin, today = new Date()): DayAll[] {
  const m = new Map(lastDays(365, today).map((date) => [date, { date, leetcode: 0, codeforces: 0, github: 0, builtin: 0, total: 0 } as DayAll]));
  const put = (k: "leetcode" | "codeforces" | "github" | "builtin", date: string, n: number) => { const d = m.get(date); if (d) { d[k] += n; d.total += n; } };
  p.leetcode?.data.calendar.forEach((d) => put("leetcode", d.date, d.count));
  p.codeforces?.data.calendar.forEach((d) => put("codeforces", d.date, d.count));
  p.github?.data.calendar.forEach((d) => put("github", d.date, d.count));
  const { ds } = b;
  [...ds.submissions.map((s) => s.created_at), ...ds.manual.map((x) => x.solved_at), ...ds.attempts.map((a) => a.created_at)].forEach((t) => put("builtin", dayKey(t), 1));
  return [...m.values()];
}

export function buildUnified(handles: Handles, platforms: Unified["platforms"], builtin: Builtin, today = new Date()): Unified {
  const { leetcode: lc, codeforces: cf, github: gh } = { leetcode: platforms.leetcode?.data, codeforces: platforms.codeforces?.data, github: platforms.github?.data };
  const topics = buildTopics(platforms, builtin);
  const calendar = buildCalendar(platforms, builtin, today);
  const { ds } = builtin;

  // totals
  const accepted = new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id));
  const diffOf = new Map(ds.problems.map((x) => [x.id, x.difficulty]));
  const bi = { easy: 0, medium: 0, hard: 0 };
  const bump = (d: string | null | undefined) => { bi[(d === "easy" || d === "hard" ? d : "medium") as keyof typeof bi]++; };
  accepted.forEach((id) => bump(diffOf.get(id)));
  ds.manual.forEach((m) => bump(m.difficulty));
  const cfBand = { easy: 0, medium: 0, hard: 0 };
  cf?.solvedByRating.forEach((r) => { cfBand[r.rating && r.rating < 1200 ? "easy" : r.rating && r.rating >= 1700 ? "hard" : "medium"] += r.solved; });
  const easy = (lc?.solved.easy ?? 0) + bi.easy + cfBand.easy, medium = (lc?.solved.medium ?? 0) + bi.medium + cfBand.medium, hard = (lc?.solved.hard ?? 0) + bi.hard + cfBand.hard;
  const doneIv = ds.interviews.filter((i) => i.status === "completed");
  const st = streaks(calendar.filter((d) => d.total > 0).map((d) => d.date), today);
  const totals: Unified["totals"] = {
    solved: (lc?.solved.all ?? 0) + (cf?.solved ?? 0) + accepted.size + ds.manual.length, easy, medium, hard,
    contributions: gh?.contributions?.total ?? gh?.calendar.reduce((s, d) => s + d.count, 0) ?? 0,
    contests: (lc?.contest?.attended ?? 0) + (cf?.contests ?? 0), interviews: doneIv.length, quizzes: ds.attempts.length,
    activeDays: calendar.filter((d) => d.total > 0).length, currentStreak: st.current, longestStreak: st.longest,
  };

  // breakdown
  const wsum = lc ? lc.solved.easy + 2 * lc.solved.medium + 3 * lc.solved.hard : 0;
  const bw = bi.easy + 2 * bi.medium + 3 * bi.hard;
  const breadth = topics.filter((t) => t.total >= 5).length;
  const dsaHas = !!lc || accepted.size + ds.manual.length > 0;
  const dsaDetail = dsaHas ? `${(lc?.solved.all ?? 0) + accepted.size + ds.manual.length} solved (${(lc?.solved.easy ?? 0) + bi.easy}E/${(lc?.solved.medium ?? 0) + bi.medium}M/${(lc?.solved.hard ?? 0) + bi.hard}H), ${breadth}/${CANON_TOPICS.length} topics with 5+ solves${lc ? "" : ". Connect LeetCode"}` : "Nothing solved yet. Connect LeetCode or solve a built-in problem";
  const rating = cf?.rating ?? null;
  const cpDetail = cf ? `Rating ${rating ?? "unrated"}${cf.rank ? ` (${cf.rank})` : ""}, ${cf.contests} contests, ${cf.solved} solved` : lc?.contest?.rating ? `LeetCode contest rating ${Math.round(lc.contest.rating)}. Connect Codeforces for more` : "Connect Codeforces to score contest skill";
  const nb = builtin.projects.length;
  const projDetail = [gh ? `${totals.contributions} contributions, ${gh.repos.length} repos, ${gh.stars} stars, ${gh.languages.length} languages` : "Connect GitHub", nb ? `${nb} built-in ${nb === 1 ? "project" : "projects"}` : ""].filter(Boolean).join("; ");
  const qTotal = ds.attempts.reduce((s, a) => s + a.total, 0);
  const qAcc = qTotal ? (100 * ds.attempts.reduce((s, a) => s + a.score, 0)) / qTotal : 0;
  const iv = interviewSummary(ds);
  const act90 = calendar.slice(-90).filter((d) => d.total > 0).length;
  const ghIn = gh ? { repos: gh.repos.length, stars: gh.stars, langs: gh.languages.length } : null;
  const sc = scoreParts({
    wTotal: wsum + bw, breadth, cf: cf ? { rating, contests: cf.contests, solved: cf.solved } : null, lcRating: lc?.contest?.rating ?? null,
    gh: ghIn, contribs: totals.contributions, nb, quizzes: ds.attempts.length, qAcc, ivCount: iv.count, ivAvg: iv.average, act90, streak: st.current,
  }, dsaHas);
  const breakdown: Unified["breakdown"] = [
    { key: "dsa", label: "DSA", score: sc.dsa, weight: WEIGHT.dsa, detail: dsaDetail },
    { key: "cp", label: "Competitive programming", score: sc.cp, weight: WEIGHT.cp, detail: cpDetail },
    { key: "projects", label: "Projects & GitHub", score: sc.projects, weight: WEIGHT.projects, detail: projDetail },
    { key: "aptitude", label: "Aptitude", score: sc.aptitude, weight: WEIGHT.aptitude, detail: ds.attempts.length ? `${Math.round(qAcc)}% accuracy over ${ds.attempts.length} quizzes` : "No quizzes yet. Take an aptitude quiz" },
    { key: "interviews", label: "Mock interviews", score: sc.interviews, weight: WEIGHT.interviews, detail: iv.count ? `${iv.count} completed, average ${iv.average}/5` : "No scored mock interviews yet. Book one" },
    { key: "consistency", label: "Consistency", score: sc.consistency, weight: WEIGHT.consistency, detail: `${act90} active days in the last 90, current streak ${st.current}` },
  ].map((x) => ({ ...x, score: Math.round(clamp(x.score)) })) as Unified["breakdown"];
  const readiness = Math.round(breakdown.reduce((s, x) => s + x.score * x.weight, 0));

  // estimated trend: month-end snapshots. shortcut: solves before the 365-day calendar are assumed constant (base), per-day solves = calendar actions; refine if platforms expose dated solves
  const solveAct = (d: DayAll) => d.leetcode + d.codeforces + d.builtin;
  const cumAll = calendar.reduce((s, d) => s + solveAct(d), 0), base = Math.max(0, totals.solved - cumAll);
  const trend: Unified["readinessTrend"] = [];
  for (let k = 11; k >= 0; k--) {
    const last = k === 0;
    const cut = last ? dayKey(today) : dayKey(new Date(today.getFullYear(), today.getMonth() - k + 1, 0, 12));
    const upto = calendar.filter((d) => d.date <= cut);
    const frac = cumAll + base ? (base + upto.reduce((s, d) => s + solveAct(d), 0)) / (base + cumAll) : 1;
    const cutMs = new Date(cut + "T23:59:59").getTime() / 1000;
    const ch = cf?.ratingHistory.filter((r) => r.ts <= cutMs) ?? [];
    const lh = lc?.contestHistory.filter((r) => r.ts <= cutMs) ?? [];
    const dsAt = { ...ds, attempts: ds.attempts.filter((a) => dayKey(a.created_at) <= cut), interviews: ds.interviews.filter((i) => dayKey(i.at) <= cut) };
    const q = dsAt.attempts.reduce((s, a) => s + a.total, 0), ivAt = interviewSummary(dsAt);
    const win = upto.slice(-90), days = Array.from(win, (d) => d.total > 0), stAt = streaks(upto.filter((d) => d.total > 0).map((d) => d.date), new Date(cut + "T12:00:00"));
    const hasDsa = (wsum + bw) * frac > 0;
    const part = scoreParts({
      wTotal: (wsum + bw) * frac, breadth: topics.filter((t) => t.total * frac >= 5).length,
      cf: cf ? { rating: ch.length ? ch[ch.length - 1].newRating : null, contests: ch.length, solved: cf.solved * frac } : null, lcRating: lh.length ? lh[lh.length - 1].rating : null,
      gh: ghIn, contribs: last ? totals.contributions : upto.reduce((s, d) => s + d.github, 0), nb,
      quizzes: dsAt.attempts.length, qAcc: q ? (100 * dsAt.attempts.reduce((s, a) => s + a.score, 0)) / q : 0, ivCount: ivAt.count, ivAvg: ivAt.average,
      act90: (days.filter(Boolean).length / Math.max(1, days.length)) * 90, streak: stAt.current,
    }, hasDsa);
    const r = last ? readiness : Math.round(Object.entries(WEIGHT).reduce((s, [key, w]) => s + Math.round(clamp(part[key as keyof typeof part])) * w, 0));
    trend.push({ month: `${MON[+cut.slice(5, 7) - 1]} ${cut.slice(2, 4)}`, readiness: r });
  }
  const first = trend.findIndex((x) => x.readiness > 0);
  const readinessTrend = trend.slice(Math.max(0, Math.min(first < 0 ? trend.length - 1 : first, trend.length - 2)));

  // this week vs last week (7-day windows ending today)
  const wk = (keys: string[]): WeekStats => {
    const set = new Set(keys), days = calendar.filter((d) => set.has(d.date)), inW = (t: string) => set.has(dayKey(t));
    const at = ds.attempts.filter((a) => inW(a.created_at)), tot = at.reduce((s, a) => s + a.total, 0);
    return {
      solves: days.reduce((s, d) => s + d.leetcode + d.codeforces, 0) + ds.submissions.filter((x) => x.status === "accepted" && inW(x.created_at)).length + ds.manual.filter((m) => inW(m.solved_at)).length,
      activeDays: days.filter((d) => d.total > 0).length, contributions: days.reduce((s, d) => s + d.github, 0), quizzes: at.length,
      quizAccuracy: tot ? Math.round((100 * at.reduce((s, a) => s + a.score, 0)) / tot) : null, interviews: ds.interviews.filter((i) => i.status === "completed" && inW(i.at)).length,
    };
  };
  const k14 = lastDays(14, today);
  const weekly = { thisWeek: wk(k14.slice(7)), lastWeek: wk(k14.slice(0, 7)) };

  return { readiness, breakdown, topics, calendar, totals, platforms, handles, builtin, insights: buildInsights({ topics, calendar, totals, platforms, builtin, handles, today }), readinessTrend, weekly };
}

function buildInsights(c: Pick<Unified, "topics" | "calendar" | "totals" | "platforms" | "builtin" | "handles"> & { today: Date }): Insight[] {
  const out: Insight[] = [];
  const { topics, calendar, totals, platforms } = c;
  const lc = platforms.leetcode?.data, cf = platforms.codeforces?.data, gh = platforms.github?.data;
  const dsaSlug = new Map(c.builtin.ds.topics.flatMap((t) => { const k = canonTopic(t.slug) ?? canonTopic(t.name); return k && t.area === "dsa" ? [[k, t.slug] as const] : []; }));
  const hrefOf = (slug: string) => (dsaSlug.has(slug) ? `/dsa/${dsaSlug.get(slug)}` : "/analytics?tab=coding");

  const top = [...topics].filter((t) => t.slug !== "implementation").sort((a, b) => b.total - a.total)[0];
  const core = topics.filter((t) => CORE.includes(t.slug)).sort((a, b) => a.total - b.total)[0];
  if (top && top.total > 0 && core && core.slug !== top.slug && core.total < top.total * 0.5) {
    out.push({ kind: "weakness", text: `${core.name}: ${core.total} solved vs ${top.total} in ${top.name}, your biggest gap`, href: hrefOf(core.slug) });
  }
  if (top && top.total > 0) out.push({ kind: "strength", text: `${top.name} is your strongest topic: ${top.total} solved across all platforms`, href: "/analytics?tab=coding" });
  const untouched = topics.filter((t) => CORE.includes(t.slug) && t.total === 0);
  if (untouched.length) out.push({ kind: "weakness", text: `${untouched.map((t) => t.name).join(", ")} ${untouched.length === 1 ? "has" : "have"} zero solves, and interviews ask about them`, href: hrefOf(untouched[0].slug) });

  if (cf && cf.ratingHistory.length >= 2) {
    const h = cf.ratingHistory.slice(-5), delta = h[h.length - 1].newRating - h[0].oldRating;
    out.push({ kind: delta >= 0 ? "strength" : "weakness", text: `Codeforces rating ${delta >= 0 ? "up" : "down"} ${Math.abs(delta)} in last ${h.length} contests (now ${h[h.length - 1].newRating})`, href: "/analytics?tab=codeforces" });
  }
  const lastDay = (k: "leetcode" | "codeforces" | "github") => { const d = [...calendar].reverse().find((x) => x[k] > 0); return d ? Math.round((c.today.getTime() - new Date(d.date + "T12:00:00").getTime()) / 86400000) : null; };
  if (lc) {
    const idle = lastDay("leetcode");
    if (lc.solved.all > 0 && lc.solved.hard / lc.solved.all < 0.1) out.push({ kind: "tip", text: `Only ${lc.solved.hard} of your ${lc.solved.all} LeetCode solves are Hard (${Math.round((100 * lc.solved.hard) / lc.solved.all)}%). Aim for one a week`, href: "/analytics?tab=leetcode" });
    if (idle === null || idle >= 14) out.push({ kind: "weakness", text: idle === null ? "No LeetCode activity in the last year" : `No LeetCode submissions in ${idle} days`, href: "/problems" });
  }
  if (gh) {
    const last30 = calendar.slice(-30).reduce((s, d) => s + d.github, 0);
    out.push(last30 ? { kind: "strength", text: `${last30} GitHub contributions in the last 30 days${gh.languages[0] ? `, mostly ${gh.languages[0].language}` : ""}`, href: "/analytics?tab=github" }
      : { kind: "weakness", text: "No GitHub contributions in the last 30 days. Recruiters check recent activity", href: "/analytics?tab=github" });
  }
  const byDay = Array(7).fill(0) as number[];
  calendar.forEach((d) => { byDay[new Date(d.date + "T12:00:00").getDay()] += d.total; });
  const best = byDay.indexOf(Math.max(...byDay));
  if (byDay[best] > 0) out.push({ kind: "tip", text: `Most productive day: ${WEEKDAYS[best]} (${byDay[best]} activities in the last year)`, href: "/analytics?tab=consistency" });
  if (totals.currentStreak >= 3) out.push({ kind: "strength", text: `${totals.currentStreak}-day streak, longest ${totals.longestStreak}. Keep it alive today`, href: "/analytics?tab=consistency" });
  else out.push({ kind: "weakness", text: `Streak is ${totals.currentStreak} ${totals.currentStreak === 1 ? "day" : "days"} (longest ${totals.longestStreak}). One small solve restarts it`, href: "/problems" });

  const areas = aptitudeAreas(c.builtin.ds).filter((a) => a.attempts > 0).sort((a, b) => a.accuracy - b.accuracy);
  if (areas.length) out.push({ kind: areas[0].accuracy < 60 ? "weakness" : "strength", text: `${areas[0].label} aptitude is your ${areas.length > 1 ? "weakest" : "only attempted"} area at ${areas[0].accuracy}% accuracy`, href: "/analytics?tab=aptitude" });
  else out.push({ kind: "tip", text: "No aptitude quizzes taken yet. Three quizzes give a reliable accuracy baseline", href: "/aptitude" });
  const iv = interviewSummary(c.builtin.ds);
  if (iv.count) { const w = [...iv.radar].sort((a, b) => a.value - b.value)[0]; out.push({ kind: "tip", text: `Weakest mock-interview criterion: ${w.label} (${w.value}/5 over ${iv.count} interviews)`, href: "/analytics?tab=interviews" }); }
  else out.push({ kind: "tip", text: "No mock interviews completed. Book one to unlock interview scoring", href: "/interviews" });
  const missing = (["leetcode", "codeforces", "github"] as const).filter((k) => !c.handles[k]);
  if (missing.length) out.push({ kind: "tip", text: `Connect ${missing.join(", ")} to sharpen your readiness score`, href: "/onboarding" });
  return out.slice(0, 10);
}

/** Everything the dashboard/analytics/coach/public profile need. userId given = that user (admin client, server only). */
export const getUnified = cache(async (userId?: string): Promise<Unified> => {
  const { handles, builtin, platforms } = await load(userId);
  return buildUnified(handles, platforms, builtin);
});
