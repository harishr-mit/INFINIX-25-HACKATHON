/* eslint-disable @typescript-eslint/no-explicit-any -- raw third-party JSON */
import type { LeetCodeStats, Day } from "./types.ts";
// @ts-expect-error TS5097: ".ts" suffix lets scripts/*.ts run under plain node (strip-types); bundler resolves it fine
import { REVALIDATE, sig, streaks, withFixture } from "./util.ts";

const gql = async (query: string, variables: Record<string, unknown>) => {
  const r = await fetch("https://leetcode.com/graphql", {
    method: "POST", headers: { "Content-Type": "application/json", Referer: "https://leetcode.com", "User-Agent": "Mozilla/5.0" },
    body: JSON.stringify({ query, variables }), ...REVALIDATE, signal: sig(),
  } as RequestInit);
  if (!r.ok) throw new Error(`leetcode ${r.status}`);
  const j = await r.json();
  if (j.errors && !j.data) throw new Error(j.errors[0]?.message ?? "graphql error");
  return j.data;
};

const Q_USER = `query($u:String!){ matchedUser(username:$u){ username
  profile{ realName userAvatar ranking countryName company school }
  submitStats{ acSubmissionNum{difficulty count submissions} totalSubmissionNum{difficulty count submissions} }
  languageProblemCount{ languageName problemsSolved }
  tagProblemCounts{ advanced{tagName tagSlug problemsSolved} intermediate{tagName tagSlug problemsSolved} fundamental{tagName tagSlug problemsSolved} }
  submissionCalendar
  badges{ displayName icon creationDate }
  userCalendar{ streak totalActiveDays activeYears }
  problemsSolvedBeatsStats{ difficulty percentage } }
  allQuestionsCount{ difficulty count } }`;
const Q_CONTEST = `query($u:String!){ userContestRanking(username:$u){ attendedContestsCount rating globalRanking totalParticipants topPercentage badge{name} }
  userContestRankingHistory(username:$u){ attended rating ranking problemsSolved totalProblems trendDirection contest{title startTime} } }`;
const Q_RECENT = `query($u:String!){ recentAcSubmissionList(username:$u, limit:20){ title titleSlug timestamp } }`;

export function normalizeLeetCode(handle: string, a: any, c: any, r: any): LeetCodeStats {
  const m = a.matchedUser;
  if (!m) throw new Error("leetcode user not found");
  const ac = (d: string) => m.submitStats.acSubmissionNum.find((x: any) => x.difficulty === d);
  const tot = (d: string) => a.allQuestionsCount.find((x: any) => x.difficulty === d)?.count ?? 0;
  const totSub = (d: string) => m.submitStats.totalSubmissionNum.find((x: any) => x.difficulty === d);
  const cal: Day[] = Object.entries(JSON.parse(m.submissionCalendar || "{}") as Record<string, number>)
    .map(([ts, count]) => ({ date: new Date(+ts * 1000).toISOString().slice(0, 10), count }))
    .sort((x, y) => x.date.localeCompare(y.date));
  const s = streaks(cal);
  const beats = (d: string) => m.problemsSolvedBeatsStats?.find((x: any) => x.difficulty === d)?.percentage ?? null;
  const tags = (["fundamental", "intermediate", "advanced"] as const).flatMap((level) =>
    (m.tagProblemCounts?.[level] ?? []).map((t: any) => ({ tag: t.tagName, slug: t.tagSlug, solved: t.problemsSolved, level })))
    .sort((x: any, y: any) => y.solved - x.solved);
  const cr = c.userContestRanking;
  const icon = (i: string | null) => (i && i.startsWith("/") ? "https://leetcode.com" + i : i);
  return {
    handle,
    realName: m.profile.realName || null, avatar: m.profile.userAvatar ?? null, ranking: m.profile.ranking ?? null,
    country: m.profile.countryName || null, company: m.profile.company || null, school: m.profile.school || null,
    solved: { all: ac("All")?.count ?? 0, easy: ac("Easy")?.count ?? 0, medium: ac("Medium")?.count ?? 0, hard: ac("Hard")?.count ?? 0 },
    totals: { all: tot("All"), easy: tot("Easy"), medium: tot("Medium"), hard: tot("Hard") },
    acceptanceRate: totSub("All")?.submissions ? +((ac("All").submissions / totSub("All").submissions) * 100).toFixed(1) : null,
    beatsPercentage: { easy: beats("Easy"), medium: beats("Medium"), hard: beats("Hard") },
    submissionsBy: m.submitStats.acSubmissionNum.map((x: any) => ({ difficulty: x.difficulty, count: x.count, submissions: x.submissions })),
    tags,
    contest: cr ? { attended: cr.attendedContestsCount, rating: cr.rating ? Math.round(cr.rating) : null, globalRanking: cr.globalRanking, totalParticipants: cr.totalParticipants, topPercentage: cr.topPercentage, badge: cr.badge?.name ?? null } : null,
    contestHistory: (c.userContestRankingHistory ?? []).filter((h: any) => h.attended).map((h: any) => ({
      title: h.contest.title, ts: h.contest.startTime, rating: Math.round(h.rating), ranking: h.ranking, solved: h.problemsSolved, totalProblems: h.totalProblems, trend: h.trendDirection })),
    calendar: cal, streak: m.userCalendar?.streak ?? s.streak, maxStreak: s.maxStreak, totalActiveDays: m.userCalendar?.totalActiveDays ?? s.activeDays,
    activeYears: m.userCalendar?.activeYears ?? [],
    recentAc: (r.recentAcSubmissionList ?? []).map((x: any) => ({ title: x.title, slug: x.titleSlug, ts: +x.timestamp })),
    languages: (m.languageProblemCount ?? []).map((l: any) => ({ language: l.languageName, solved: l.problemsSolved })).sort((x: any, y: any) => y.solved - x.solved),
    badges: (m.badges ?? []).map((b: any) => ({ name: b.displayName, icon: icon(b.icon), ts: b.creationDate ?? null })),
  };
}

export const getLeetCode = (handle: string) =>
  withFixture("leetcode", handle, async () => {
    const [a, c, r] = await Promise.all([gql(Q_USER, { u: handle }), gql(Q_CONTEST, { u: handle }).catch(() => ({})), gql(Q_RECENT, { u: handle }).catch(() => ({}))]);
    return normalizeLeetCode(handle, a, c, r);
  });
