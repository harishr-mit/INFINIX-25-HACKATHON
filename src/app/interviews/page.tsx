import Link from "next/link";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { TYPES, STATUS_LABEL, RUBRIC } from "@/lib/interviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InterviewTabs } from "./tabs";
import { BentoCard, BentoGrid, EmptyState, PageShell, SectionHeader, StatCard } from "@/components/kit";
import { Columns, RubricRadar, Trend } from "@/components/charts";
import { SlotChips, SlotInputs } from "./slots";
import { CalendarClock, ClipboardCheck, Star, Trophy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { applyInterviewer, requestInterview } from "./actions";
import { fmtDate, fmtDateTime } from "@/lib/format";

type Req = { id: number; student_id: string; interviewer_id: string | null; type: string; topics: string[]; preferred_slots: string | null; status: string; scheduled_at: string | null; created_at: string };

export default async function Interviews() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("profiles").select("interviewer_status").eq("id", user!.id).single();
  const approved = p?.interviewer_status === "approved";
  const { data: all } = await sb.from("interview_requests").select("*").order("created_at", { ascending: false });
  const reqs = (all ?? []) as Req[];
  const mine = reqs.filter((r) => r.student_id === user!.id);
  const board = reqs.filter((r) => r.status === "open" && r.student_id !== user!.id);
  const taking = reqs.filter((r) => r.interviewer_id === user!.id);
  // names via the service role: students can't read other profiles under RLS; only full_name is exposed
  const ids = [...new Set(reqs.flatMap((r) => [r.student_id, r.interviewer_id]).filter(Boolean))] as string[];
  const { data: names } = await createAdmin().from("profiles").select("id, full_name").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  // analytics: the student's own scored interviews, one rubric (RUBRIC in lib/interviews)
  const { data: scoreRows } = mine.length ? await sb.from("interview_scores").select("request_id, rubric, created_at").in("request_id", mine.map((r) => r.id)) : { data: [] };
  const scores = (scoreRows ?? []).map((s) => {
    const rub = (s.rubric ?? {}) as Record<string, number>;
    const vals = RUBRIC.map(([k]) => Number(rub[k])).filter((n) => n > 0);
    return { at: s.created_at as string, rub, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0, type: mine.find((r) => r.id === s.request_id)?.type ?? "" };
  }).filter((s) => s.avg > 0).sort((a, b) => a.at.localeCompare(b.at));
  const catAvg = RUBRIC.map(([k, label]) => ({ label, value: scores.length ? Math.round((scores.reduce((s, x) => s + (x.rub[k] ?? 0), 0) / scores.length) * 10) / 10 : 0 }));
  const best = [...catAvg].sort((a, b) => b.value - a.value)[0], worst = [...catAvg].sort((a, b) => a.value - b.value)[0];
  const overall = scores.length ? Math.round((scores.reduce((s, x) => s + x.avg, 0) / scores.length) * 10) / 10 : 0;
  const byType = Object.entries(TYPES).map(([k, label]) => ({ type: label, Interviews: mine.filter((r) => r.type === k && r.status !== "cancelled").length }));
  const nowIso = new Date().toISOString();
  const upcoming = mine.filter((r) => r.status === "scheduled" && r.scheduled_at && r.scheduled_at >= nowIso).sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!));
  const nm = (id: string | null) => names?.find((n) => n.id === id)?.full_name ?? "—";

  const row = (r: Req, who: string, cta?: string) => (
    <Link key={r.id} href={`/interviews/${r.id}`} className="glass lift flex items-center justify-between gap-3 p-3">
      <div className="min-w-0">
        <div className="font-medium">{TYPES[r.type]} <span className="font-normal text-muted-foreground">· {who}</span></div>
        <div className="text-sm text-muted-foreground">{r.topics?.join(", ") || "Any topics"}{r.scheduled_at ? ` · ${fmtDateTime(r.scheduled_at)}` : ""}</div>
        {!r.scheduled_at && r.preferred_slots && <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">free: <SlotChips value={r.preferred_slots} /></div>}
      </div>
      {cta ? <span className="bg-brand-gradient shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">{cta}</span> : <Badge variant="outline">{STATUS_LABEL[r.status]}</Badge>}
    </Link>
  );
  const sel = "h-9 rounded-md border bg-background px-2 text-sm";

  const requestForm = (
    <section className="glass space-y-3 p-5">
      <SectionHeader title="Request a practice interview" description="An approved interviewer picks it up and schedules a call." />
      <form action={requestInterview} className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Interview type<select name="type" className={sel}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Topics (comma separated)<Input name="topics" placeholder="e.g. Arrays, DBMS" /></label>
        <SlotInputs />
        <Button type="submit" className="sm:col-span-2">Post request to the board</Button>
      </form>
    </section>
  );
  const myRequests = (
    <section className="space-y-2">
      <SectionHeader title="My requests" />
      {mine.map((r) => row(r, r.interviewer_id ? `with ${nm(r.interviewer_id)}` : "waiting for an interviewer"))}
      {!mine.length && <EmptyState icon={ClipboardCheck} title="No requests yet" hint="Post one and an interviewer will pick it up." />}
    </section>
  );

  const analytics = (
    <section className="space-y-4">
      <SectionHeader title="Your interview analytics" description="Scored by interviewers on one rubric: 1 to 5 per criterion." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Scored interviews" value={scores.length} icon={ClipboardCheck} hint={`${mine.filter((r) => r.status !== "cancelled").length} requested`} />
        <StatCard label="Average score" value={scores.length ? `${overall}` : "–"} suffix={scores.length ? " / 5" : ""} icon={Star} hint={scores.length > 1 ? `latest ${scores.at(-1)!.avg.toFixed(1)}` : undefined} />
        <StatCard label="Strongest" value={<span className="text-xl">{scores.length ? best.label : "–"}</span>} icon={Trophy} hint={scores.length ? `${best.value} / 5` : undefined} />
        <StatCard label="Needs work" value={<span className="text-xl">{scores.length ? worst.label : "–"}</span>} icon={Star} hint={scores.length ? `${worst.value} / 5` : undefined} />
      </div>
      {scores.length ? (
        <BentoGrid>
          <BentoCard span={6} title="Score trend"><Trend data={scores.map((s) => ({ day: fmtDate(s.at), score: Math.round(s.avg * 10) / 10 }))} yKey="score" name="Average (1-5)" domain={[0, 5]} /></BentoCard>
          <BentoCard span={6} title="Rubric profile"><RubricRadar data={catAvg} /></BentoCard>
          <BentoCard span={6} title="Average per criterion">
            <ul className="space-y-2.5">
              {[...catAvg].sort((a, b) => b.value - a.value).map((c) => (
                <li key={c.label} className="text-sm"><div className="flex justify-between"><span>{c.label}{c.label === best.label && <span className="ml-2 text-xs text-success">best</span>}{c.label === worst.label && <span className="ml-2 text-xs text-warning">focus here</span>}</span><span className="text-muted-foreground tabular-nums">{c.value} / 5</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${(c.value / 5) * 100}%` }} /></div></li>
              ))}
            </ul>
          </BentoCard>
          <BentoCard span={6} title="Interviews by type"><Columns data={byType} xKey="type" series={[{ key: "Interviews", name: "Interviews" }]} /></BentoCard>
        </BentoGrid>
      ) : <EmptyState icon={Star} title="No scored interviews yet" hint="Once an interviewer scores a mock interview, your trend, rubric profile and weak spots show up here." />}
      <div className="glass p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground"><CalendarClock className="size-4 text-primary" />Upcoming sessions</h3>
        {upcoming.length ? <div className="space-y-2">{upcoming.map((r) => row(r, r.interviewer_id ? `with ${nm(r.interviewer_id)}` : "interviewer to be confirmed"))}</div>
          : <p className="text-sm text-muted-foreground">Nothing scheduled. Post a request below and it appears here once an interviewer picks a time.</p>}
      </div>
    </section>
  );

  return (
    <PageShell title="Mock interviews" subtitle={approved
      ? "You are an interviewer. Pick a student from the board, schedule a call, then score them on the rubric."
      : "Practise with a real person: post a request, an approved interviewer schedules a call, then scores you on a rubric."}>
      <InterviewTabs active="peer" />
      {analytics}

      {approved ? (
        <>
          <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
            <section className="glass glow space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">Interview board</h2>
                <Badge className="px-2.5 text-sm">{board.length} open</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Students waiting for an interviewer. Open a request to accept it and set the time.</p>
              <div className="space-y-2">
                {board.map((r) => row(r, `from ${nm(r.student_id)}`, "Review and accept →"))}
                {!board.length && <EmptyState title="No open requests right now" hint="New ones appear here as students post them." />}
              </div>
            </section>
            <section className="glass space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">Interviews I take</h2>
                <Badge variant="outline" className="px-2.5 text-sm">{taking.length}</Badge>
              </div>
              <div className="space-y-2">
                {taking.map((r) => row(r, `candidate ${nm(r.student_id)}`))}
                {!taking.length && <EmptyState title="None accepted yet" hint="Choose one from the board." />}
              </div>
            </section>
          </div>
          <details className="glass p-4">
            <summary className="cursor-pointer font-medium">My own practice interviews ({mine.length})</summary>
            <div className="mt-4 grid gap-8 lg:grid-cols-2">{requestForm}{myRequests}</div>
          </details>
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">{requestForm}{myRequests}</div>
          <section className="glass space-y-2 self-start p-4">
            <h2 className="text-sm font-semibold">Become an interviewer</h2>
            <p className="text-xs text-muted-foreground">Final-year students and alumni can interview other students.</p>
            {p?.interviewer_status === "pending" ? <p className="rounded-lg border p-3 text-sm">Your application is with an admin. You will get access to the board once it is approved.</p>
              : p?.interviewer_status === "revoked" ? <p className="rounded-lg border p-3 text-sm text-muted-foreground">Your interviewer access was revoked. Contact an admin.</p>
              : <form action={applyInterviewer}><Button type="submit" size="sm">Become an interviewer</Button></form>}
          </section>
        </div>
      )}
    </PageShell>
  );
}
