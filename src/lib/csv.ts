/** Tiny RFC-4180 CSV parser: quoted fields, "" escapes, CRLF/LF, BOM, quoted newlines. Returns rows of cells. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = ""; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export const FIELDS = ["title", "url", "difficulty", "topic", "date", "platform", "status"] as const;
export type Field = (typeof FIELDS)[number];
export type Mapping = Partial<Record<Field, number>>;

// header-name guesses per field (LeetCode exports/extensions use Title, Difficulty, Topic Tags, URL, Date/Timestamp)
const HINTS: Record<Field, RegExp> = {
  title: /title|name|problem|question/i, url: /url|link|slug/i, difficulty: /difficult|level/i,
  topic: /topic|tag|categor/i, date: /date|time|solved|submitted|when/i, platform: /platform|site|source/i, status: /status|result|verdict/i,
};
export function guessMapping(headers: string[]): Mapping {
  const m: Mapping = {}, used = new Set<number>();
  for (const f of FIELDS) {
    const i = headers.findIndex((h, j) => !used.has(j) && HINTS[f].test(h));
    if (i >= 0) { m[f] = i; used.add(i); }
  }
  return m;
}

export function normDifficulty(v: string): "easy" | "medium" | "hard" | null {
  const c = v.trim().toLowerCase()[0];
  return c === "e" ? "easy" : c === "m" ? "medium" : c === "h" ? "hard" : null;
}

/** ISO string, or null if unparseable. Accepts unix seconds/ms and anything Date.parse takes. */
export function normDate(v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  const ms = /^\d{13}$/.test(t) ? +t : /^\d{9,10}$/.test(t) ? +t * 1000 : Date.parse(t);
  return Number.isNaN(ms) || ms > Date.now() + 864e5 ? null : new Date(ms).toISOString();
}

export const isSolved = (v: string) => /^\s*(accepted|solved|ac|ok|yes|true|done|1)\b/i.test(v);

// keyword fragments per seeded DSA topic slug; first tag that hits wins. shortcut: add a slug here when new topics are seeded.
const TOPIC_WORDS: Record<string, string[]> = {
  arrays: ["array", "two pointer", "sliding window", "prefix sum", "matrix", "sorting"], strings: ["string"],
  hashing: ["hash"], "binary-search": ["binary search"], dp: ["dynamic", "dp"], stacks: ["stack", "queue"],
};
export function matchTopic(cell: string, topics: { id: number; slug: string }[]): number | null {
  for (const tag of cell.toLowerCase().split(/[,;|]/)) {
    for (const t of topics) if (TOPIC_WORDS[t.slug]?.some((w) => tag.includes(w))) return t.id;
  }
  return null;
}
