// Pure: no imports, so scripts/test-analytics.ts can run it directly.
export const dayKey = (d: Date | string | number) => new Date(d).toLocaleDateString("en-CA"); // local YYYY-MM-DD

const dayNum = (k: string) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };

/** Streak = consecutive local days with any activity, ending today (or yesterday if today has none yet). */
export function streaks(dates: (string | Date)[], today = new Date()) {
  const days = new Set(dates.map(dayKey));
  const todayN = dayNum(dayKey(today));
  const has = (n: number) => days.has(new Date((n + 0.5) * 86400000).toISOString().slice(0, 10));
  let current = 0;
  for (let n = has(todayN) ? todayN : todayN - 1; has(n); n--) current++;
  let longest = 0, run = 0, prev = NaN;
  for (const n of [...days].map(dayNum).sort((a, b) => a - b)) { run = n === prev + 1 ? run + 1 : 1; prev = n; longest = Math.max(longest, run); }
  return { current, longest, doneToday: days.has(dayKey(today)), days };
}

/** The last n local day keys, oldest first (for the activity strip). */
export const lastDays = (n: number, today = new Date()) =>
  Array.from({ length: n }, (_, i) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - 1 - i), 12)));

/** True if any date falls within the last `days` days. */
export const activeWithin = (dates: (string | Date)[], days: number, now = new Date()) => dates.some((t) => new Date(t).getTime() >= now.getTime() - days * 86400000);
