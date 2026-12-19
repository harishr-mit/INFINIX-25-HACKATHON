// Upcoming contests from free public APIs. Never throws: failed sources yield [].
export type Contest = { platform: "leetcode" | "codeforces" | "codechef"; name: string; url: string; start: string; durationMin: number };

const get = (url: string, init?: RequestInit) => fetch(url, { ...init, next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

const codeforces = async (): Promise<Contest[]> => {
  const j = await get("https://codeforces.com/api/contest.list?gym=false");
  return (j.result as { id: number; name: string; phase: string; startTimeSeconds: number; durationSeconds: number }[])
    .filter((c) => c.phase === "BEFORE")
    .map((c) => ({ platform: "codeforces", name: c.name, url: `https://codeforces.com/contests/${c.id}`, start: new Date(c.startTimeSeconds * 1000).toISOString(), durationMin: Math.round(c.durationSeconds / 60) }));
};

const leetcode = async (): Promise<Contest[]> => {
  const j = await get("https://leetcode.com/graphql", { method: "POST", headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" }, body: JSON.stringify({ query: "{ upcomingContests { title titleSlug startTime duration } }" }) });
  return (j.data.upcomingContests as { title: string; titleSlug: string; startTime: number; duration: number }[])
    .map((c) => ({ platform: "leetcode", name: c.title, url: `https://leetcode.com/contest/${c.titleSlug}`, start: new Date(c.startTime * 1000).toISOString(), durationMin: Math.round(c.duration / 60) }));
};

const codechef = async (): Promise<Contest[]> => {
  const j = await get("https://www.codechef.com/api/list/contests/all");
  return (j.future_contests as { contest_code: string; contest_name: string; contest_start_date_iso: string; contest_duration: string }[])
    .map((c) => ({ platform: "codechef", name: c.contest_name, url: `https://www.codechef.com/${c.contest_code}`, start: new Date(c.contest_start_date_iso).toISOString(), durationMin: Number(c.contest_duration) || 0 }));
};

export async function getUpcomingContests(): Promise<Contest[]> {
  const all = await Promise.all([codeforces(), leetcode(), codechef()].map((p) => p.catch(() => [] as Contest[])));
  const now = Date.now();
  return all.flat().filter((c) => +new Date(c.start) > now).sort((a, b) => +new Date(a.start) - +new Date(b.start));
}

/** Google Calendar "add event" template link (no API). */
export function calendarUrl(c: Contest) {
  const f = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const s = +new Date(c.start);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(c.name)}&dates=${f(s)}/${f(s + c.durationMin * 60000)}&details=${encodeURIComponent(c.url)}`;
}
