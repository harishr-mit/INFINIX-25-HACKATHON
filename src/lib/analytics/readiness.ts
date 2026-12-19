// Pure: readiness, focus-next and dashboard series from one student's rows. No imports (see scripts/test-analytics.ts).
export type Dataset = {
  topics: { id: number; slug: string; name: string; area: string }[];
  problems: { id: number; topic_id: number | null; difficulty: string }[];
  submissions: { problem_id: number; status: string; language: string; created_at: string }[];
  manual: { topic_id: number | null; difficulty: string | null; solved_at: string }[];
  attempts: { topic_id: number | null; score: number; total: number; time_taken_s: number; created_at: string }[];
  interviews: { status: string; type: string; topics: string[]; at: string; rubric: Record<string, number> | null }[];
};
export type TopicReadiness = {
  id: number; slug: string; name: string; area: string; readiness: number; started: boolean; reason: string;
  signals: { coding?: number; quiz?: number; interview?: number; goal?: number };
};

const W = { easy: 1, medium: 2, hard: 3 } as Record<string, number>;
const WEIGHTS = { coding: 0.4, quiz: 0.3, interview: 0.2, goal: 0.1 };
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const dayOf = (t: string | number | Date) => new Date(t).toLocaleDateString("en-CA");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDay = (k: string) => `${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}`; // "2026-12-05" -> "5 Dec", same style as fmtDate
const rubricAvg = (r: Record<string, number>) => mean(Object.values(r));
const matches = (tok: string, t: { name: string; slug: string }) => {
  const x = tok.trim().toLowerCase(), n = t.name.toLowerCase();
  return !!x && (x === t.slug || n.includes(x) || x.includes(n));
};

/** Per-topic readiness 0-100 = weighted mean of the signals the topic has (coding solve rate weighted by difficulty,
 *  recent quiz accuracy, mean interview rubric x20, goal pace). `pace` maps topic id -> goal pace 0-100. */
export function computeReadiness(ds: Dataset, pace: Map<number, number> = new Map()) {
  const solved = new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id));
  const topics: TopicReadiness[] = ds.topics.map((t) => {
    const signals: TopicReadiness["signals"] = {};
    if (t.area === "dsa") {
      const ps = ds.problems.filter((p) => p.topic_id === t.id);
      const total = ps.reduce((s, p) => s + (W[p.difficulty] ?? 1), 0);
      if (total) {
        const got = ps.filter((p) => solved.has(p.id)).reduce((s, p) => s + (W[p.difficulty] ?? 1), 0)
          + ds.manual.filter((m) => m.topic_id === t.id).reduce((s, m) => s + (W[m.difficulty ?? "medium"] ?? 2), 0);
        signals.coding = Math.min(100, Math.round((got / total) * 100));
      }
      const ivs = ds.interviews.filter((i) => i.status === "completed" && i.rubric && i.topics?.some((k) => matches(k, t)));
      if (ivs.length) signals.interview = Math.round(mean(ivs.map((i) => rubricAvg(i.rubric!))) * 20);
    } else {
      const at = ds.attempts.filter((a) => a.topic_id === t.id).sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(-5);
      if (at.length) signals.quiz = Math.round(mean(at.map((a) => (a.score / a.total) * 100)));
    }
    if (pace.has(t.id)) signals.goal = Math.round(pace.get(t.id)!);
    const keys = Object.keys(signals) as (keyof typeof WEIGHTS)[];
    const wsum = keys.reduce((s, k) => s + WEIGHTS[k], 0);
    const readiness = wsum ? Math.round(keys.reduce((s, k) => s + WEIGHTS[k] * signals[k]!, 0) / wsum) : 0;
    const reason = signals.coding !== undefined && (signals.quiz === undefined)
      ? (signals.coding === 0 ? "No problems solved yet" : `${signals.coding}% of the roadmap solved`)
      : signals.quiz !== undefined ? `Quiz accuracy ${signals.quiz}%` : "Not started";
    return { id: t.id, slug: t.slug, name: t.name, area: t.area, readiness, started: wsum > 0 && (signals.coding ?? 0) + (signals.quiz ?? 0) + (signals.interview ?? 0) > 0, reason, signals };
  });
  const area = (a: string) => Math.round(mean(topics.filter((t) => t.area === a).map((t) => t.readiness)));
  return { topics, overall: Math.round(mean(topics.map((t) => t.readiness))), dsa: area("dsa"), aptitude: area("aptitude") };
}

/** The 5 weakest topics; unstarted ones win ties so "never tried" surfaces first. */
export const focusNext = (topics: TopicReadiness[], n = 5) =>
  [...topics].sort((a, b) => a.readiness - b.readiness || Number(a.started) - Number(b.started)).slice(0, n);

export function dailySubmissions(ds: Dataset, days = 14, today = new Date()) {
  const keys = Array.from({ length: days }, (_, i) => dayOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i), 12)));
  return keys.map((k) => {
    const day = ds.submissions.filter((s) => dayOf(s.created_at) === k);
    return { day: shortDay(k), accepted: day.filter((s) => s.status === "accepted").length, other: day.filter((s) => s.status !== "accepted").length };
  });
}
export function codingSummary(ds: Dataset) {
  const solved = new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id));
  const byLang = new Map<string, number>();
  ds.submissions.forEach((s) => byLang.set(s.language, (byLang.get(s.language) ?? 0) + 1));
  return {
    solved: solved.size, logged: ds.manual.length, submissions: ds.submissions.length,
    acceptance: ds.submissions.length ? Math.round((ds.submissions.filter((s) => s.status === "accepted").length / ds.submissions.length) * 100) : 0,
    languages: [...byLang].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })),
    byTopic: ds.topics.filter((t) => t.area === "dsa").map((t) => {
      const ps = ds.problems.filter((p) => p.topic_id === t.id);
      return { name: t.name, solved: ps.filter((p) => solved.has(p.id)).length, total: ps.length, pct: ps.length ? Math.round((ps.filter((p) => solved.has(p.id)).length / ps.length) * 100) : 0 };
    }),
  };
}
export const quizTrend = (ds: Dataset, last = 15) =>
  [...ds.attempts].sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(-last).map((a) => ({ day: shortDay(dayOf(a.created_at)), accuracy: Math.round((a.score / a.total) * 100) }));
export function aptitudeAreas(ds: Dataset) {
  const slug = new Map(ds.topics.map((t) => [t.id, t.slug]));
  return [["quant", "Quantitative"], ["logical", "Logical"], ["verbal", "Verbal"]].map(([p, label]) => {
    const at = ds.attempts.filter((a) => (slug.get(a.topic_id ?? -1) ?? "").startsWith(p + "-"));
    const total = at.reduce((s, a) => s + a.total, 0);
    return { label, attempts: at.length, accuracy: total ? Math.round((at.reduce((s, a) => s + a.score, 0) / total) * 100) : 0, avgTime: at.length ? Math.round(mean(at.map((a) => a.time_taken_s))) : 0 };
  });
}
const RUBRIC_LABEL: Record<string, string> = { problem_solving: "Problem solving", communication: "Communication", code_quality: "Code quality", technical_depth: "Technical depth", confidence: "Confidence" };
export function interviewSummary(ds: Dataset) {
  const done = ds.interviews.filter((i) => i.status === "completed" && i.rubric).sort((a, b) => a.at.localeCompare(b.at));
  return {
    count: done.length,
    average: done.length ? +mean(done.map((i) => rubricAvg(i.rubric!))).toFixed(1) : 0,
    trend: done.map((i) => ({ day: shortDay(dayOf(i.at)), score: +rubricAvg(i.rubric!).toFixed(1) })),
    radar: Object.entries(RUBRIC_LABEL).map(([k, label]) => ({ label, value: done.length ? +mean(done.map((i) => i.rubric![k] ?? 0)).toFixed(1) : 0 })),
  };
}

/** Where `mine` stands among `others` (0-100: share of others you are ahead of, ties count half). null when nobody to compare with. */
export function percentile(mine: number, others: number[]) {
  if (!others.length) return null;
  return Math.round((100 * (others.filter((o) => o < mine).length + 0.5 * others.filter((o) => o === mine).length)) / others.length);
}
