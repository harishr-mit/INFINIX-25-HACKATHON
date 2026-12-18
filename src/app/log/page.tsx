import { SubmitBtn } from "@/components/submit-btn";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Importer } from "./importer";
import { EditBox } from "@/components/edit-box";
import { deleteSolve, updateSolve } from "./actions";
import { ConfirmForm } from "@/components/confirm-form";
import { PracticeTabs } from "@/components/practice-tabs";
import { fmtDate } from "@/lib/format";

async function add(fd: FormData) {
  "use server";
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const title = String(fd.get("title") ?? "").trim();
  if (!user || !title) return;
  await sb.from("manual_solves").insert({
    user_id: user.id, title, url: fd.get("url") || null, platform: fd.get("platform") || null,
    topic_id: fd.get("topic_id") ? Number(fd.get("topic_id")) : null, difficulty: fd.get("difficulty") || null,
  });
  revalidatePath("/log");
}

const sel = "rounded-md border bg-background px-2 py-2 text-sm";

export default async function Log() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: rows }] = await Promise.all([
    sb.from("topics").select("id, name").eq("area", "dsa").order("sort"),
    sb.from("manual_solves").select("id, title, url, platform, difficulty, solved_at, topic_id, topics(name)").eq("user_id", user!.id).order("solved_at", { ascending: false }).limit(50),
  ]);
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Code</h1>
      <PracticeTabs active="log" />
      <p className="text-sm text-muted-foreground">Solved problems on LeetCode, GFG, Codeforces or other sites? Add them here (one by one or from a CSV) so your dashboard counts them too.</p>
      <Importer />
      <form action={add} className="grid gap-2 sm:grid-cols-2">
        <Input name="title" placeholder="Problem title" required className="sm:col-span-2" />
        <Input name="url" type="url" placeholder="Link (optional)" />
        <Input name="platform" placeholder="Platform (LeetCode…)" />
        <select name="topic_id" className={sel}><option value="">Topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <select name="difficulty" className={sel}><option value="">Difficulty</option><option>easy</option><option>medium</option><option>hard</option></select>
        <Button type="submit" className="sm:col-span-2">Add</Button>
      </form>
      <ul className="divide-y rounded-lg border">
        {rows?.map((r) => (
          <li key={r.id} className="p-3 text-sm">
            <div className="flex items-center justify-between">
              <span>{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline">{r.title}</a> : r.title}
                <span className="ml-2 text-muted-foreground">{[r.platform, (r.topics as unknown as { name: string } | null)?.name, r.difficulty].filter(Boolean).join(" · ")}</span></span>
              <span className="flex items-center gap-3 text-muted-foreground">{fmtDate(r.solved_at)}<ConfirmForm action={deleteSolve} message={`Delete "${r.title}" from your log?`}><input type="hidden" name="id" value={r.id} /><SubmitBtn className="grid size-8 place-items-center rounded-md text-base hover:bg-red-500/15 hover:text-red-400" aria-label={`Delete ${r.title}`} title="Delete">✕</SubmitBtn></ConfirmForm></span>
            </div>
            <EditBox>
              <form action={updateSolve} className="grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="id" value={r.id} /><input type="hidden" name="orig_date" value={r.solved_at.slice(0, 10)} />
                <Input name="title" defaultValue={r.title} required className="sm:col-span-2" />
                <Input name="url" type="url" defaultValue={r.url ?? ""} placeholder="Link" />
                <Input name="platform" defaultValue={r.platform ?? ""} placeholder="Platform" />
                <select name="topic_id" defaultValue={r.topic_id ?? ""} className={sel}><option value="">Topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                <select name="difficulty" defaultValue={r.difficulty ?? ""} className={sel}><option value="">Difficulty</option><option>easy</option><option>medium</option><option>hard</option></select>
                <Input name="date" type="date" defaultValue={r.solved_at.slice(0, 10)} />
                <Button type="submit" size="sm">Save</Button>
              </form>
            </EditBox>
          </li>
        ))}
        {!rows?.length && <li className="p-3 text-sm text-muted-foreground">Nothing logged yet.</li>}
      </ul>
    </div>
  );
}
