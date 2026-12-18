"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { matchTopic, normDate, normDifficulty } from "@/lib/csv";

export type ImportRow = { title: string; url?: string; difficulty?: string; topic?: string; date?: string; platform?: string };
export type ImportResult = { added: number; duplicates: number; noTopic: number; error?: string };

const MAX_ROWS = 2000;

export async function importSolves(rows: ImportRow[], defaultPlatform: string): Promise<ImportResult> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { added: 0, duplicates: 0, noTopic: 0, error: "Not signed in" };
  if (rows.length > MAX_ROWS) return { added: 0, duplicates: 0, noTopic: 0, error: `Max ${MAX_ROWS} rows per import` };

  const [{ data: topics }, { data: existing }] = await Promise.all([
    sb.from("topics").select("id, slug").eq("area", "dsa"),
    sb.from("manual_solves").select("title, url, platform").eq("user_id", user.id),
  ]);
  const key = (title: string, url?: string | null, platform?: string | null) =>
    (url?.trim().toLowerCase().replace(/\/$/, "") || `${title.trim().toLowerCase()}|${(platform ?? "").toLowerCase()}`);
  const seen = new Set((existing ?? []).map((e) => key(e.title, e.url, e.platform)));

  const out: Record<string, unknown>[] = [];
  let duplicates = 0, noTopic = 0;
  for (const r of rows) {
    const title = String(r.title ?? "").trim().slice(0, 300);
    if (!title) continue;
    const url = /^https?:\/\//i.test(r.url ?? "") ? r.url!.trim() : null; // only http(s) links are rendered as <a>
    const platform = (r.platform?.trim() || defaultPlatform.trim() || null)?.slice(0, 60) ?? null;
    const k = key(title, url, platform);
    if (seen.has(k)) { duplicates++; continue; }
    seen.add(k);
    const topic_id = r.topic ? matchTopic(r.topic, topics ?? []) : null;
    if (!topic_id) noTopic++;
    const solved_at = r.date ? normDate(r.date) : null;
    out.push({ user_id: user.id, title, url, platform, topic_id, difficulty: r.difficulty ? normDifficulty(r.difficulty) : null, ...(solved_at && { solved_at }) });
  }
  for (let i = 0; i < out.length; i += 500) {
    const { error } = await sb.from("manual_solves").insert(out.slice(i, i + 500));
    if (error) return { added: i, duplicates, noTopic, error: error.message };
  }
  revalidatePath("/log"); revalidatePath("/dashboard"); revalidatePath("/dsa");
  return { added: out.length, duplicates, noTopic };
}
