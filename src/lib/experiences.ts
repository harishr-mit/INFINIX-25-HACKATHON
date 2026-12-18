export const CATEGORIES = [
  ["communication", "Communication Skills", "Ability to communicate ideas clearly and effectively"],
  ["confidence", "Confidence", "Confidence, composure and self-assurance during the interview"],
  ["technical_skills", "Technical Skills", "Ability to apply technical knowledge relevant to the role"],
  ["problem_solving", "Problem-Solving Ability", "Approach to analysing and solving problems"],
  ["technical_knowledge", "Technical Knowledge", "Understanding of concepts relevant to the position"],
  ["critical_thinking", "Critical Thinking", "Ability to reason logically and evaluate alternatives"],
  ["adaptability", "Adaptability", "Ability to handle unfamiliar questions and changing situations"],
  ["clarity", "Clarity of Thought", "Ability to structure answers and explain reasoning logically"],
  ["professionalism", "Professionalism", "Attitude, preparation and professional conduct"],
  ["overall", "Overall Performance", "The interviewer's overall assessment of the candidate"],
] as const;
export const CATEGORY_KEYS = CATEGORIES.map((c) => c[0]) as string[];
export const SCALE = ["Needs Improvement", "Below Expectations", "Meets Expectations", "Exceeds Expectations", "Excellent"];
export const TYPES = ["Technical", "HR", "Behavioral", "System Design", "Coding Round", "Managerial", "Other"];
export const MODES: Record<string, string> = { online: "Online", in_person: "In-person", phone: "Phone" };
export const TEXT_FIELDS = [
  ["strengths", "Key Strengths"], ["improvements", "Areas for Improvement"], ["suggestions", "Suggestions for Improvement"], ["comments", "Additional Comments"],
] as const;

/** Validates a public feedback payload; returns the clean value or an error message. Used by the API (server side) and mirrored in the form. */
export function parseFeedback(body: unknown): { ok: true; ratings: Record<string, number>; text: Record<string, string | null> } | { ok: false; error: string } {
  const b = (body ?? {}) as { ratings?: Record<string, unknown> } & Record<string, unknown>;
  const ratings: Record<string, number> = {};
  for (const k of CATEGORY_KEYS) {
    const n = Number(b.ratings?.[k]);
    if (!Number.isInteger(n) || n < 1 || n > 5) return { ok: false, error: "Please rate every category from 1 to 5." };
    ratings[k] = n;
  }
  const text: Record<string, string | null> = {};
  for (const [k] of TEXT_FIELDS) {
    const v = typeof b[k] === "string" ? (b[k] as string).trim() : "";
    if (v.length > 2000) return { ok: false, error: "Text answers can be at most 2000 characters." };
    text[k] = v || null;
  }
  return { ok: true, ratings, text };
}
