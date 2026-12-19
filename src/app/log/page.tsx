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
import { BentoCard, BentoGrid, EmptyState, PageShell } from "@/components/kit";
import { BarRow, DIFF_COLOR, Donut, Legend } from "@/app/dsa/parts";
import { ListChecks } from "lucide-react";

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

const sel = "rounded-md border border-white/10 bg-white/[0.04] px-2 py-2 text-sm";

export default async function Log() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: rows }] = await Promise.all([
    sb.from("topics").select("id, name").eq("area", "dsa").order("sort"),
    sb.from("manual_solves").select("id, title, url, platform, difficulty, solved_at, topic_id, topics(name)").eq("user_id", user!.id).order("solved_at", { ascending: false }),
  ]);
  const all = rows ?? [];
  const count = (key: (r: (typeof all)[number]) => string) => { const m = new Map<string, number>(); for (const r of all) m.set(key(r), (m.get(key(r)) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const plat = count((r) => r.platform || "Other");
  const diffs = (["easy", "medium", "hard"] as const).map((d) => ({ label: d, value: all.filter((r) => r.difficulty === d).length, color: DIFF_COLOR[d] }));
  const weeks = Array.from({ length: 8 }, (_, i) => { const end = +new Date() - (7 - i) * 6048e5; return all.filter((r) => { const t = +new Date(r.solved_at); return t <= end && t > end - 6048e5; }).length; });
  const wmax = Math.max(1, ...weeks);
  return (
    <PageShell title="Solve log" subtitle="Solved problems on LeetCode, GFG, Codeforces or other sites? Add them here, one by one or from a CSV, so your dashboard counts them too.">
      <PracticeTabs active="log" />
      {all.length > 0 && (
        <BentoGrid>
          <BentoCard span={4} title="Solves by platform" icon={ListChecks}><div className="space-y-2.5">{plat.slice(0, 5).map(([k, n]) => <BarRow key={k} label={k} value={n} max={plat[0][1]} />)}</div></BentoCard>
          <BentoCard span={4} title="Solves by difficulty">
            <div className="flex items-center gap-4"><Donut slices={diffs} size={110} stroke={12}><span className="text-xl font-semibold tabular-nums">{all.length}</span></Donut><div className="flex-1"><Legend items={diffs} /></div></div>
          </BentoCard>
          <BentoCard span={4} title="Solves per week (last 8)">
            <div className="flex h-24 items-end gap-1.5">{weeks.map((n, i) => <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${n} solves`}><span className="text-[10px] tabular-nums text-muted-foreground">{n || ""}</span><div className="w-full rounded-t bg-chart-1" style={{ height: `${Math.max(n ? 6 : 2, (n / wmax) * 64)}px`, opacity: n ? 1 : 0.25 }} /></div>)}</div>
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>8 weeks ago</span><span>this week</span></div>
          </BentoCard>
        </BentoGrid>
      )}
      <Importer />
      <form action={add} className="glass grid gap-2 p-4 sm:grid-cols-2">
        <h2 className="text-sm font-medium sm:col-span-2">Add a solve</h2>
        <Input name="title" placeholder="Problem title" required className="sm:col-span-2" />
        <Input name="url" type="url" placeholder="Link (optional)" />
        <Input name="platform" placeholder="Platform (LeetCode…)" />
        <select name="topic_id" className={sel}><option value="">Topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <select name="difficulty" className={sel}><option value="">Difficulty</option><option>easy</option><option>medium</option><option>hard</option></select>
        <Button type="submit" className="sm:col-span-2">Add</Button>
      </form>
      <ul className="glass divide-y divide-white/10 overflow-hidden">
        {all.slice(0, 50).map((r) => (
          <li key={r.id} className="p-3 text-sm">
            <div className="flex items-center justify-between">
              <span>{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline">{r.title}</a> : r.title}
                <span className="ml-2 text-muted-foreground">{[r.platform, (r.topics as unknown as { name: string } | null)?.name, r.difficulty].filter(Boolean).join(" · ")}</span></span>
              <span className="flex items-center gap-3 text-muted-foreground">{fmtDate(r.solved_at)}<ConfirmForm action={deleteSolve} message={`Delete "${r.title}" from your log?`}><input type="hidden" name="id" value={r.id} /><SubmitBtn className="grid size-8 place-items-center rounded-md text-base hover:bg-destructive/15 hover:text-destructive" aria-label={`Delete ${r.title}`} title="Delete">✕</SubmitBtn></ConfirmForm></span>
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
        </ul>
      {!all.length && <EmptyState icon={ListChecks} title="Nothing logged yet" hint="Add a solve above or import a CSV and your analytics will appear here." />}
      {all.length > 50 && <p className="text-xs text-muted-foreground">Showing the latest 50 of {all.length}.</p>}
    </PageShell>
  );
}
