/* eslint-disable @typescript-eslint/no-explicit-any -- raw third-party JSON */
import type { GitHubStats, Day } from "./types.ts";
// @ts-expect-error TS5097: ".ts" suffix lets scripts/*.ts run under plain node (strip-types); bundler resolves it fine
import { bump, entries, getJson, REVALIDATE, sig, streaks, withFixture } from "./util.ts";

const headers = (): Record<string, string> => ({
  Accept: "application/vnd.github+json", "User-Agent": "placeprep",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});
const rest = <T>(p: string) => getJson<T>(`https://api.github.com${p}`, { headers: headers() });

const CAL = `query($u:String!){ user(login:$u){ contributionsCollection{ totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions totalRepositoryContributions
  contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }`;

async function contributions(handle: string) {
  if (!process.env.GITHUB_TOKEN) return null; // GraphQL requires auth
  const r = await fetch("https://api.github.com/graphql", { method: "POST", headers: headers(), body: JSON.stringify({ query: CAL, variables: { u: handle } }), ...REVALIDATE, signal: sig() } as RequestInit);
  if (!r.ok) return null;
  return (await r.json()).data?.user?.contributionsCollection ?? null;
}

export const getGitHub = (handle: string) =>
  withFixture("github", handle, async () => {
    const [u, all, cc] = await Promise.all([
      rest<any>(`/users/${handle}`),
      rest<any[]>(`/users/${handle}/repos?per_page=100&sort=pushed&type=owner`),
      contributions(handle).catch(() => null),
    ]);
    const own = all.filter((r) => !r.fork);
    const repos = own.map((r) => ({ name: r.name, description: r.description, url: r.html_url, stars: r.stargazers_count, forks: r.forks_count, language: r.language, pushedAt: r.pushed_at, createdAt: r.created_at, topics: r.topics ?? [], sizeKb: r.size }));
    const langBytes = new Map<string, number>(), langRepos = new Map<string, number>(), primary = new Map<string, number>(), topics = new Map<string, number>();
    repos.forEach((r) => { if (r.language) bump(primary, r.language); r.topics.forEach((t: string) => bump(topics, t)); });
    // per-repo language bytes for the ~15 most recently pushed repos (one request each, cached)
    await Promise.all(own.slice(0, 15).map(async (r) => {
      try { for (const [l, b] of Object.entries(await rest<Record<string, number>>(`/repos/${handle}/${r.name}/languages`))) { bump(langBytes, l, b); bump(langRepos, l); } } catch { /* skip repo */ }
    }));
    const cal: Day[] = (cc?.contributionCalendar.weeks ?? []).flatMap((w: any) => w.contributionDays.map((d: any) => ({ date: d.date, count: d.contributionCount })));
    const st = streaks(cal);
    return {
      handle: u.login, name: u.name, avatar: u.avatar_url, bio: u.bio, company: u.company, location: u.location, blog: u.blog || null,
      followers: u.followers, following: u.following, publicRepos: u.public_repos, createdAt: u.created_at,
      stars: repos.reduce((a, r) => a + r.stars, 0), forks: repos.reduce((a, r) => a + r.forks, 0),
      watchers: own.reduce((a, r) => a + (r.watchers_count ?? 0), 0), openIssues: own.reduce((a, r) => a + (r.open_issues_count ?? 0), 0),
      languages: entries(langBytes).map(([language, bytes]) => ({ language, bytes, repos: langRepos.get(language) ?? 0 })),
      repoLanguages: entries(primary).map(([language, repos]) => ({ language, repos })),
      topics: entries(topics).map(([topic, repos]) => ({ topic, repos })),
      repos, topRepos: [...repos].sort((a, b) => b.stars - a.stars).slice(0, 6),
      contributions: cc ? { total: cc.contributionCalendar.totalContributions, commits: cc.totalCommitContributions, pullRequests: cc.totalPullRequestContributions, issues: cc.totalIssueContributions, reviews: cc.totalPullRequestReviewContributions, repositories: cc.totalRepositoryContributions } : null,
      calendar: cal, streak: st.streak, maxStreak: st.maxStreak, activeDays: st.activeDays,
    } satisfies GitHubStats;
  });
