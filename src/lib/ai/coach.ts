// Server-only. Builds a compact, PII-free context from Unified and talks to Gemini; rule-based fallback when Gemini is unavailable.
import type { Unified } from "@/lib/analytics/unified";
import { askGemini } from "./gemini";

export type CoachPlan = {
  summary: string;
  focus: { topic: string; why: string; actions: string[] }[];
  week: { day: string; tasks: string[] }[];
  warnings: string[];
  source: "gemini" | "offline";
};

// shortcut: per-instance memory cache of the last Gemini plan (6 h); lost on restart, fine for demo.
const g = globalThis as unknown as { __coachPlans?: Map<string, { at: number; plan: CoachPlan }> };
const plans = (g.__coachPlans ??= new Map());
export const getCachedPlan = (id: string) => { const e = plans.get(id); return e && Date.now() - e.at < 6 * 3600_000 ? e.plan : null; };
export const setCachedPlan = (id: string, plan: CoachPlan) => { if (plan.source === "gemini") plans.set(id, { at: Date.now(), plan }); };

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function buildContext(u: Unified, targets: string[] = []) {
  const sorted = [...u.topics].sort((a, b) => b.score - a.score);
  const sum = (a: number, b: number) => u.calendar.slice(a, b).reduce((s, d) => s + d.total, 0);
  const n = u.calendar.length;
  return {
    readiness: Math.round(u.readiness),
    breakdown: u.breakdown.map((b) => ({ area: b.label, score: Math.round(b.score), detail: b.detail })),
    strongTopics: sorted.slice(0, 4).map((t) => `${t.name} ${Math.round(t.score)}`),
    weakTopics: sorted.slice(-5).reverse().map((t) => `${t.name} ${Math.round(t.score)}`),
    totals: u.totals,
    activity: { last7: sum(n - 7, n), prev7: sum(n - 14, n - 7) },
    platformsConnected: Object.entries(u.handles).filter(([, v]) => v).map(([k]) => k),
    targetCompanies: targets.slice(0, 5),
    insights: u.insights.slice(0, 5).map((i) => i.text),
  };
}

export function fallbackPlan(u: Unified): CoachPlan {
  const weak = [...u.topics].sort((a, b) => a.score - b.score).slice(0, 3);
  const lowArea = [...u.breakdown].sort((a, b) => a.score - b.score)[0];
  const t = weak.map((w) => w.name);
  const pick = (i: number) => t[i % Math.max(1, t.length)] ?? "mixed problems";
  return {
    summary: `Your readiness is ${Math.round(u.readiness)}/100. Your weakest area is ${lowArea?.label ?? "consistency"}${t.length ? ` and your weakest topics are ${t.join(", ")}` : ""}. This week: fix those first, then keep a daily streak.`,
    focus: weak.map((w) => ({ topic: w.name, why: `Coverage score is only ${Math.round(w.score)}/100 (${w.total} solved).`, actions: [`Solve 3 easy then 2 medium ${w.name} problems`, `Review one solved ${w.name} problem and re-implement it from memory`] })),
    week: DAYS.map((day, i) => ({
      day,
      tasks: i === 5 ? ["Take one mock interview", "Review the week's mistakes"] : i === 6 ? ["Rest or light revision", "Plan next week's goals"] : [`2 ${pick(i)} problems`, i % 2 ? "15-min aptitude quiz" : "Revise one concept note"],
    })),
    warnings: u.insights.filter((i) => i.kind === "weakness").slice(0, 3).map((i) => i.text),
    source: "offline",
  };
}

const SYSTEM = "You are PlacePrep Coach, a concise, encouraging placement-preparation coach for Indian campus students. Use ONLY the provided JSON stats; never invent numbers. Be specific and actionable.";

export async function generatePlan(u: Unified, targets: string[]): Promise<CoachPlan> {
  const ctx = JSON.stringify(buildContext(u, targets));
  const raw = await askGemini(
    `Student stats JSON: ${ctx}\nReturn JSON exactly shaped {"summary":string,"focus":[{"topic":string,"why":string,"actions":string[]}] (3 items),"week":[{"day":"Mon".."Sun","tasks":string[]}] (7 items, 2-3 short tasks each),"warnings":string[] (0-3)}.`,
    { json: true, system: SYSTEM },
  );
  try {
    const p = JSON.parse((raw ?? "").replace(/^\s*```(?:json)?|```\s*$/g, ""));
    if (typeof p.summary === "string" && Array.isArray(p.focus) && Array.isArray(p.week) && p.week.length) {
      return { summary: p.summary, focus: p.focus.slice(0, 4), week: p.week.slice(0, 7), warnings: Array.isArray(p.warnings) ? p.warnings : [], source: "gemini" };
    }
  } catch { /* fall through */ }
  if (raw) console.warn("[coach] fallback: Gemini plan did not match the schema");
  return fallbackPlan(u);
}

export async function chat(u: Unified, targets: string[], message: string): Promise<{ answer: string; source: "gemini" | "offline" }> {
  const ai = await askGemini(
    `Student stats JSON: ${JSON.stringify(buildContext(u, targets))}\n\nStudent question: ${message.slice(0, 500)}\n\nAnswer in under 150 words. Markdown allowed: **bold** and "- " bullet lists only.`,
    { system: SYSTEM },
  );
  if (ai) return { answer: ai.trim(), source: "gemini" };
  const p = fallbackPlan(u);
  return { answer: `**Quick answer** (AI unavailable). ${p.summary}\n\n${p.focus.map((f) => `- **${f.topic}**: ${f.actions[0]}`).join("\n")}`, source: "offline" };
}
