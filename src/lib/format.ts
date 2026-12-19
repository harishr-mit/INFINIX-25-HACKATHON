const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** One date style for the whole app: "18 Dec 2026". Accepts "2026-12-18" or any ISO timestamp (shown in the viewer's... server's day, kept simple). */
// All dates are shown in Indian time, whatever the server's zone (Vercel runs on UTC).
const IST = 5.5 * 3600000;
/** Parse a date; a bare datetime-local value ("2026-12-20T18:00") means IST wall-clock time. */
export const parseIST = (d: string | Date) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d) ? new Date(`${d}:00+05:30`) : new Date(d);
const ist = (d: string | Date) => new Date(parseIST(d).getTime() + IST); // read with getUTC*
export const fmtDate = (d: string | Date) => { const x = ist(d); return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
/** "18 Dec 2026, 6:30 pm" (no seconds) */
export const fmtDateTime = (d: string | Date) => { const x = ist(d), h = x.getUTCHours(); return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}, ${h % 12 || 12}:${String(x.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
/** Now as a datetime-local value in IST, for <input min>. */
export const nowLocalIST = () => new Date(Date.now() + IST).toISOString().slice(0, 16);
/** 301 -> "5m 1s", 45 -> "45s" */
export const fmtSecs = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`);
