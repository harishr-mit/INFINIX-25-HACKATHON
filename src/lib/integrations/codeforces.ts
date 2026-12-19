/* eslint-disable @typescript-eslint/no-explicit-any -- raw third-party JSON */
import type { CodeforcesStats, Day } from "./types.ts";
// @ts-expect-error TS5097: ".ts" suffix lets scripts/*.ts run under plain node (strip-types); bundler resolves it fine
import { bump, entries, getJson, iso, streaks, withFixture } from "./util.ts";

const api = async <T>(method: string, qs: string): Promise<T> => {
  const j = await getJson<{ status: string; result: T; comment?: string }>(`https://codeforces.com/api/${method}?${qs}`);
  if (j.status !== "OK") throw new Error(j.comment ?? "codeforces error");
  return j.result;
};
const days = (m: Map<string, number>): Day[] => [...m.entries()].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));

export function computeCodeforces(handle: string, u: any, ratings: any[], subs: any[]): CodeforcesStats {
  const byTag = new Map<string, number>(), byRating = new Map<number, number>(), verdicts = new Map<string, number>();
  const langSubs = new Map<string, number>(), langSolved = new Map<string, number>();
  const cal = new Map<string, number>(), acCal = new Map<string, number>();
  const solvedSet = new Set<string>();
  const recent: CodeforcesStats["recentSolved"] = [];
  for (const s of subs) { // newest first
    const key = `${s.problem.contestId ?? "x"}-${s.problem.index}-${s.problem.name}`;
    const d = iso(s.creationTimeSeconds);
    bump(verdicts, s.verdict ?? "TESTING"); bump(langSubs, s.programmingLanguage); bump(cal, d);
    if (s.verdict === "OK") {
      bump(acCal, d);
      if (!solvedSet.has(key)) {
        solvedSet.add(key);
        (s.problem.tags ?? []).forEach((t: string) => bump(byTag, t));
        bump(byRating, s.problem.rating ?? 0); bump(langSolved, s.programmingLanguage);
        if (recent.length < 20) recent.push({ name: s.problem.name, contestId: s.problem.contestId, index: s.problem.index, rating: s.problem.rating, ts: s.creationTimeSeconds });
      }
    }
  }
  const hist = ratings.map((r) => ({ contestId: r.contestId, name: r.contestName, ts: r.ratingUpdateTimeSeconds, rank: r.rank, oldRating: r.oldRating, newRating: r.newRating, delta: r.newRating - r.oldRating }));
  const st = streaks(days(cal));
  return {
    handle: u.handle, avatar: u.titlePhoto ?? u.avatar ?? null, country: u.country ?? null, city: u.city ?? null, organization: u.organization ?? null,
    rating: u.rating ?? null, maxRating: u.maxRating ?? null, rank: u.rank ?? null, maxRank: u.maxRank ?? null,
    friendOf: u.friendOfCount ?? 0, contribution: u.contribution ?? 0, registeredAt: u.registrationTimeSeconds ?? 0,
    contests: hist.length, ratingHistory: hist,
    bestRank: hist.length ? Math.min(...hist.map((h) => h.rank)) : null,
    maxUp: hist.length ? Math.max(...hist.map((h) => h.delta)) : null, maxDown: hist.length ? Math.min(...hist.map((h) => h.delta)) : null,
    totalSubmissions: subs.length, solved: solvedSet.size,
    solvedByTag: entries(byTag).map(([tag, solved]) => ({ tag, solved })),
    solvedByRating: [...byRating.entries()].sort((a, b) => a[0] - b[0]).map(([rating, solved]) => ({ rating, solved })),
    verdicts: entries(verdicts).map(([verdict, count]) => ({ verdict, count })),
    languages: entries(langSubs).map(([language, submissions]) => ({ language, submissions, solved: langSolved.get(language) ?? 0 })),
    calendar: days(cal), acCalendar: days(acCal), streak: st.streak, maxStreak: st.maxStreak, totalActiveDays: st.activeDays,
    recentSolved: recent,
  };
}

export const getCodeforces = (handle: string) =>
  withFixture("codeforces", handle, async () => {
    const q = `handle=${encodeURIComponent(handle)}`;
    const [info, ratings, subs] = await Promise.all([
      api<any[]>("user.info", `handles=${encodeURIComponent(handle)}`),
      api<any[]>("user.rating", q).catch(() => []), // unrated users return an empty list or error
      api<any[]>("user.status", `${q}&from=1&count=10000`),
    ]);
    return computeCodeforces(handle, info[0], ratings, subs);
  });
