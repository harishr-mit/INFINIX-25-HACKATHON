export const TYPES: Record<string, string> = { dsa: "DSA", hr: "HR", system_design: "System design", core_cs: "Core CS" };
export const RUBRIC: [string, string][] = [
  ["problem_solving", "Problem solving"], ["communication", "Communication"], ["code_quality", "Code quality"],
  ["technical_depth", "Technical depth"], ["confidence", "Confidence"],
];
export const STATUS_LABEL: Record<string, string> = { open: "Open", scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled" };

// Time slots are stored in interview_requests.preferred_slots as comma-joined datetime-local values ("2026-12-20T18:00"),
// read in the server's local time (the demo server and the browser are the same laptop). Older rows hold free text.
const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export const MAX_SLOTS = 3;
/** The concrete slots of a request, or null when it holds legacy free text. */
export function parseSlots(s: string | null | undefined): string[] | null {
  const parts = (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return parts.length && parts.every((p) => SLOT_RE.test(p)) ? parts : null;
}
/** Valid, future, de-duplicated, sorted slots from a form; at most MAX_SLOTS. */
export function slotsFromForm(fd: FormData): string[] {
  const now = Date.now();
  const ok = fd.getAll("slot").map((v) => String(v).trim()).filter((v) => SLOT_RE.test(v) && new Date(v).getTime() > now);
  return [...new Set(ok)].sort().slice(0, MAX_SLOTS);
}
