import type { Day, PlatformResult } from "./types.ts";
import fs from "node:fs";
import path from "node:path";

// Next's fetch cache rejects bodies over 2MB (CF user.status), so fetch raw and cache the normalized result in withFixture instead.
export const REVALIDATE = { cache: "no-store" } as const;
export const iso = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10);
export const sig = () => AbortSignal.timeout(8000);

export async function getJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  let r = await fetch(url, { ...init, ...REVALIDATE, signal: sig() } as RequestInit);
  if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 1500)); r = await fetch(url, { ...init, ...REVALIDATE, signal: sig() } as RequestInit); } // codeforces rate limit
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.json() as Promise<T>;
}

/** Longest and current streak from a day list (days with count>0). Current streak tolerates "today not yet active". */
export function streaks(days: Day[]): { streak: number; maxStreak: number; activeDays: number } {
  const set = new Set(days.filter((d) => d.count > 0).map((d) => d.date));
  const sorted = [...set].sort();
  const t = (d: string) => Date.parse(d + "T00:00:00Z") / 86400000;
  let max = 0, run = 0, prev = NaN;
  for (const d of sorted) { run = t(d) - prev === 1 ? run + 1 : 1; prev = t(d); max = Math.max(max, run); }
  let cur = 0;
  let day = Math.floor(Date.now() / 86400000);
  if (!set.has(new Date(day * 86400000).toISOString().slice(0, 10))) day -= 1;
  while (set.has(new Date(day * 86400000).toISOString().slice(0, 10))) { cur++; day--; }
  return { streak: cur, maxStreak: max, activeDays: set.size };
}

export const bump = <K>(m: Map<K, number>, k: K, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
export const entries = <K, V extends number>(m: Map<K, V>) => [...m.entries()].sort((a, b) => b[1] - a[1]);

const dir = path.join(process.cwd(), "src/lib/integrations/fixtures");
export const fixturePath = (platform: string, handle: string) => path.join(dir, `${platform}-${handle.toLowerCase()}.json`);

// shortcut: per-instance memory cache (globalThis survives dev HMR); use unstable_cache/Redis if deployed multi-instance.
const g = globalThis as unknown as { __integ?: Map<string, { at: number; v: unknown; ttl: number }> };
const memo = (g.__integ ??= new Map());

/** Live fetch -> fixture fallback -> null. Never throws. Result cached 1h (live) / 5min (fixture) per platform+handle. */
export async function withFixture<T>(platform: string, handle: string, live: () => Promise<T>): Promise<PlatformResult<T> | null> {
  const k = `${platform}:${handle.toLowerCase()}`, hit = memo.get(k);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.v as PlatformResult<T>;
  const put = <R,>(v: R, ttl: number) => (memo.set(k, { at: Date.now(), v, ttl }), v);
  try {
    return put({ data: await live(), source: "live" as const, fetchedAt: new Date().toISOString() }, 3_600_000);
  } catch (e) {
    console.warn(`[integrations] ${platform}/${handle} live failed: ${(e as Error).message}`);
  }
  try {
    const f = JSON.parse(fs.readFileSync(fixturePath(platform, handle), "utf8")) as PlatformResult<T>;
    return put({ ...f, source: "fixture" as const }, 300_000);
  } catch { return null; }
}
