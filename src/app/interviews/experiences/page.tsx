import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { MODES } from "@/lib/experiences";
import { createExperience } from "./actions";
import { ExperienceFields } from "./shared";

export const metadata = { title: "Mock Interview · PlacePrep" };

export default async function Experiences() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: list } = await sb.from("interview_experiences").select("id, company, role, interview_date, type, round, mode").eq("user_id", user!.id).order("interview_date", { ascending: false });
  const ids = (list ?? []).map((e) => e.id);
  const { data: links } = ids.length ? await sb.from("experience_links").select("experience_id, status, id").in("experience_id", ids).order("id") : { data: [] };
  const { data: fb } = ids.length ? await sb.from("experience_feedback").select("experience_id").in("experience_id", ids) : { data: [] };
  const status = (id: number) => {
    if (fb?.some((f) => f.experience_id === id)) return ["Received", "text-green-400"] as const;
    const last = links?.filter((l) => l.experience_id === id).at(-1);
    if (!last) return ["No link yet", "text-muted-foreground"] as const;
    return last.status === "active" ? (["Pending", "text-amber-400"] as const) : (["Link disabled", "text-muted-foreground"] as const);
  };
  return (
    <div className="max-w-4xl space-y-6">
      <div><Link href="/interviews" className="text-sm text-muted-foreground hover:underline">← Mock interviews</Link>
        <h1 className="text-2xl font-semibold">Mock Interview</h1>
        <p className="text-sm text-muted-foreground">Keep a record of interviews you attended, send a private link to your interviewer for structured feedback (no account needed), and keep your own notes.</p></div>
      <details className="rounded-lg border p-4" open={!list?.length}>
        <summary className="cursor-pointer font-medium text-primary">+ Add Interview Experience</summary>
        <form action={createExperience} className="mt-4 grid gap-3 sm:grid-cols-2"><ExperienceFields /><Button type="submit" className="sm:col-span-2">Save interview</Button></form>
      </details>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Your interviews</h2>
        {list?.map((e) => { const [label, cls] = status(e.id); return (
          <Link key={e.id} href={`/interviews/experiences/${e.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 hover:bg-muted/40">
            <div className="min-w-0"><div className="font-medium">{e.company} <span className="font-normal text-muted-foreground">· {e.role}</span></div>
              <div className="text-sm text-muted-foreground">{fmtDate(e.interview_date)} · {e.type} · {e.round} · {MODES[e.mode]}</div></div>
            <Badge variant="outline" className={cls}>Feedback: {label}</Badge>
          </Link>); })}
        {!list?.length && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No interviews yet. Add the first one above.</p>}
      </section>
    </div>
  );
}
