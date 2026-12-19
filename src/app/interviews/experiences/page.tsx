import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { CATEGORIES, MODES } from "@/lib/experiences";
import { createExperience } from "./actions";
import { ExperienceFields } from "./shared";
import { InterviewTabs } from "../tabs";
import { BentoCard, BentoGrid, EmptyState, PageShell, SectionHeader, StatCard } from "@/components/kit";
import { Columns, HBars } from "@/components/charts";
import { CheckCircle2, ClipboardList, Star } from "lucide-react";

export const metadata = { title: "Interview log · PlacePrep" };

export default async function Experiences() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: list } = await sb.from("interview_experiences").select("id, company, role, interview_date, type, round, mode").eq("user_id", user!.id).order("interview_date", { ascending: false });
  const ids = (list ?? []).map((e) => e.id);
  const { data: links } = ids.length ? await sb.from("experience_links").select("experience_id, status, id").in("experience_id", ids).order("id") : { data: [] };
  const { data: fb } = ids.length ? await sb.from("experience_feedback").select("experience_id, ratings").in("experience_id", ids) : { data: [] };
  const status = (id: number) => {
    if (fb?.some((f) => f.experience_id === id)) return ["Received", "text-success"] as const;
    const last = links?.filter((l) => l.experience_id === id).at(-1);
    if (!last) return ["No link yet", "text-muted-foreground"] as const;
    return last.status === "active" ? (["Pending", "text-warning"] as const) : (["Link disabled", "text-muted-foreground"] as const);
  };
  const ratings = (fb ?? []).map((f) => f.ratings as Record<string, number>);
  const overallAvg = ratings.length ? Math.round((ratings.flatMap((r) => Object.values(r)).reduce((a, b) => a + b, 0) / Math.max(ratings.flatMap((r) => Object.values(r)).length, 1)) * 10) / 10 : 0;
  const perCat = CATEGORIES.map(([k, label]) => ({ label, value: Math.round((ratings.reduce((s, r) => s + (r[k] ?? 0), 0) / Math.max(ratings.length, 1)) * 10) / 10 })).sort((a, b) => b.value - a.value);
  const typeCount = new Map<string, number>(); (list ?? []).forEach((e) => typeCount.set(e.type, (typeCount.get(e.type) ?? 0) + 1));
  const monthCount = new Map<string, number>(); [...(list ?? [])].reverse().forEach((e) => { const k = fmtDate(e.interview_date).split(" ").slice(1).join(" "); monthCount.set(k, (monthCount.get(k) ?? 0) + 1); });
  return (
    <PageShell title="Interview log" subtitle="Log any interview you had, here or at a company. Send the interviewer a private link to rate you (no account needed), and keep your own notes.">
      <InterviewTabs active="log" />
      {!!list?.length && (
        <section className="space-y-4">
          <SectionHeader title="Log analytics" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Interviews logged" value={list.length} icon={ClipboardList} />
            <StatCard label="Feedback received" value={ratings.length} icon={CheckCircle2} hint={`${list.length - ratings.length} waiting`} />
            <StatCard label="Average rating" value={ratings.length ? `${overallAvg}` : "–"} suffix={ratings.length ? " / 5" : ""} icon={Star} />
            <StatCard label="Companies" value={new Set(list.map((e) => e.company.toLowerCase())).size} />
          </div>
          <BentoGrid>
            <BentoCard span={4} title="By type"><Columns data={[...typeCount].map(([t, n]) => ({ t, n }))} xKey="t" series={[{ key: "n", name: "Interviews" }]} /></BentoCard>
            <BentoCard span={4} title="Per month"><Columns data={[...monthCount].map(([m, n]) => ({ m, n }))} xKey="m" series={[{ key: "n", name: "Interviews", color: "var(--chart-2)" }]} /></BentoCard>
            <BentoCard span={4} title="Interviewer feedback by category">{ratings.length ? <HBars data={perCat} xKey="label" yKey="value" name="Average (1-5)" max={5} labelWidth={120} /> : <p className="py-8 text-center text-sm text-muted-foreground">Ratings appear once an interviewer submits feedback.</p>}</BentoCard>
          </BentoGrid>
        </section>
      )}
      <details className="glass p-4" open={!list?.length}>
        <summary className="cursor-pointer font-medium text-primary">+ Log an interview</summary>
        <form action={createExperience} className="mt-4 grid gap-3 sm:grid-cols-2"><ExperienceFields /><Button type="submit" className="sm:col-span-2">Save interview</Button></form>
      </details>
      <section className="space-y-2">
        <SectionHeader title="Your interviews" />
        {list?.map((e) => { const [label, cls] = status(e.id); return (
          <Link key={e.id} href={`/interviews/experiences/${e.id}`} className="glass lift flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="min-w-0"><div className="font-medium">{e.company} <span className="font-normal text-muted-foreground">· {e.role}</span></div>
              <div className="text-sm text-muted-foreground">{fmtDate(e.interview_date)} · {e.type} · {e.round} · {MODES[e.mode]}</div></div>
            <Badge variant="outline" className={cls}>Feedback: {label}</Badge>
          </Link>); })}
        {!list?.length && <EmptyState icon={ClipboardList} title="No interviews logged yet" hint="Log the first one above." />}
      </section>
    </PageShell>
  );
}
