"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function updateSolve(fd: FormData) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const title = str(fd, "title");
  if (!user || !title) return;
  const url = str(fd, "url"), diff = str(fd, "difficulty"), date = str(fd, "date");
  await sb.from("manual_solves").update({
    title: title.slice(0, 300), url: /^https?:\/\//i.test(url) ? url : null, platform: str(fd, "platform").slice(0, 60) || null,
    topic_id: fd.get("topic_id") ? Number(fd.get("topic_id")) : null, difficulty: ["easy", "medium", "hard"].includes(diff) ? diff : null,
    // keep the stored timestamp unless the day actually changed
    ...(date && date !== str(fd, "orig_date") && { solved_at: `${date}T12:00:00Z` }),
  }).eq("id", Number(fd.get("id"))).eq("user_id", user.id);
  ["/log", "/dashboard", "/dsa"].forEach((p) => revalidatePath(p));
}

export async function deleteSolve(fd: FormData) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  await sb.from("manual_solves").delete().eq("id", Number(fd.get("id"))).eq("user_id", user.id);
  ["/log", "/dashboard", "/dsa"].forEach((p) => revalidatePath(p));
}
