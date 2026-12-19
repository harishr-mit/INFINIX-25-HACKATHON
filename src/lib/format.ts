const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** One date style for the whole app: "18 Dec 2026". Accepts "2026-12-18" or any ISO timestamp (shown in the viewer's... server's day, kept simple). */
export const fmtDate = (d: string | Date) => { const x = new Date(d); return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`; };
/** "18 Dec 2026, 6:30 pm" (no seconds) */
export const fmtDateTime = (d: string | Date) => { const x = new Date(d), h = x.getHours(); return `${fmtDate(x)}, ${h % 12 || 12}:${String(x.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
/** 301 -> "5m 1s", 45 -> "45s" */
export const fmtSecs = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`);
