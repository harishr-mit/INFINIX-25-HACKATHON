import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { solvedIds } from "@/lib/dsa";
import { fmtDateTime } from "@/lib/format";
import { Editor } from "./editor";

import { DIFF_CLS as DIFF } from "@/app/dsa/parts";
const VERDICT: Record<string, [string, string]> = { accepted: ["Accepted", "bg-success/15 text-success"], wrong: ["Wrong answer", "bg-destructive/15 text-destructive"], tle: ["Time limit exceeded", "bg-warning/15 text-warning"], error: ["Runtime or compile error", "bg-destructive/15 text-destructive"] };

function Inline({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).map((s, j) =>
    s.startsWith("**") ? <strong key={j}>{s.slice(2, -2)}</strong>
    : s.startsWith("`") ? <code key={j} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em]">{s.slice(1, -1)}</code>
    : s.startsWith("*") ? <em key={j}><Inline text={s.slice(1, -1)} /></em> : s)}</>;
}

export default async function Problem({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("problems").select("id, slug, title, difficulty, statement_md, sample_input, sample_output, starter_code, topic_id, roadmap_step, topics(slug, name)").eq("slug", slug).single();
  if (!p) notFound();
  const topic = p.topics as unknown as { slug: string; name: string } | null;
  const [{ data: siblings }, solved, { data: subs }] = await Promise.all([
    sb.from("problems").select("id, slug, title, roadmap_step").eq("topic_id", p.topic_id).order("roadmap_step"),
    solvedIds(sb, user!.id),
    tab === "submissions" ? sb.from("submissions").select("id, status, language, created_at").eq("user_id", user!.id).eq("problem_id", p.id).order("created_at", { ascending: false }).limit(30) : Promise.resolve({ data: [] }),
  ]);
  const i = siblings?.findIndex((s) => s.id === p.id) ?? -1;
  const prev = i > 0 ? siblings![i - 1] : null, next = siblings && i >= 0 && i < siblings.length - 1 ? siblings[i + 1] : null;
  const isSolved = solved.has(p.id);
  const diff = p.difficulty as keyof typeof DIFF;
  const paras = (p.statement_md as string).split("\n\n");

  const tabLink = (t: string, label: string, on: boolean) => (
    <Link href={t ? `?tab=${t}` : `/problems/${p.slug}`} aria-current={on ? "page" : undefined}
      className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${on ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</Link>
  );
  const nav = (s: { slug: string; title: string } | null, dir: "prev" | "next") => s
    ? <Link href={`/problems/${s.slug}`} title={`${dir === "prev" ? "Previous" : "Next"}: ${s.title}`} aria-label={`${dir === "prev" ? "Previous" : "Next"} problem: ${s.title}`} className="glass lift grid size-8 place-items-center !rounded-md">{dir === "prev" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}</Link>
    : <span className="grid size-8 place-items-center rounded-md border border-white/10 opacity-30">{dir === "prev" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}</span>;

  return (
    <div className="page-shell mx-auto flex w-full max-w-[96rem] flex-col gap-3 lg:h-[calc(100vh-5.5rem)]">
      <div className="flex shrink-0 items-center gap-3 text-sm">
        {topic ? <Link href={`/dsa/${topic.slug}`} className="text-muted-foreground hover:text-foreground">← {topic.name}</Link> : <Link href="/dsa" className="text-muted-foreground hover:text-foreground">← DSA</Link>}
        <div className="ml-auto flex items-center gap-2"><span className="text-xs text-muted-foreground">{i >= 0 ? `${i + 1} / ${siblings!.length}` : ""}</span>{nav(prev, "prev")}{nav(next, "next")}</div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-2">
        {/* left: description / submissions */}
        <section className="glass flex min-h-[20rem] flex-col overflow-hidden">
          <div className="flex shrink-0 border-b border-white/10 bg-white/[0.03]">{tabLink("", "Description", tab !== "submissions")}{tabLink("submissions", "Submissions", tab === "submissions")}</div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {tab === "submissions" ? (
              <>
                <h2 className="text-lg font-semibold">Your submissions</h2>
                {subs?.length ? (
                  <table className="w-full text-sm"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="py-2">Status</th><th>Language</th><th>Submitted</th></tr></thead>
                    <tbody>{subs.map((s) => { const [label, cls] = VERDICT[s.status] ?? [s.status, ""]; return (
                      <tr key={s.id} className="border-b last:border-0"><td className="py-2.5"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{label}</span></td><td className="capitalize">{s.language}</td><td className="text-muted-foreground">{fmtDateTime(s.created_at)}</td></tr>); })}</tbody></table>
                ) : <p className="text-sm text-muted-foreground">No submissions yet. Write your solution and press Submit.</p>}
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <h1 className="text-2xl font-semibold">{i >= 0 ? `${i + 1}. ` : ""}{p.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-full px-2.5 py-1 font-medium capitalize ${DIFF[diff] ?? ""}`}>{p.difficulty}</span>
                    {topic && <Link href={`/dsa/${topic.slug}`} className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground hover:text-foreground">{topic.name}</Link>}
                    {isSolved && <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="size-4" /> Solved</span>}
                  </div>
                </div>
                {paras.map((para, k) => para.startsWith("::hints::")
                  ? <details key={k} className="rounded-md border border-white/10 bg-white/[0.04] px-3 py-2 text-sm"><summary className="cursor-pointer font-medium">Hint</summary><p className="mt-2 leading-relaxed text-muted-foreground"><Inline text={para.replace("::hints::", "").trim()} /></p></details>
                  : <p key={k} className="text-[0.95rem] leading-7"><Inline text={para} /></p>)}
                <div className="space-y-2">
                  <h2 className="font-semibold">Example</h2>
                  <div className="space-y-2 rounded-md border-l-2 border-primary/60 bg-white/[0.04] p-3 font-mono text-sm">
                    <div><span className="font-sans font-medium">Input:</span><pre className="mt-1 whitespace-pre-wrap">{p.sample_input}</pre></div>
                    <div><span className="font-sans font-medium">Output:</span><pre className="mt-1 whitespace-pre-wrap">{p.sample_output}</pre></div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* right: editor + console */}
        <Editor slug={p.slug} starter={p.starter_code} sampleInput={p.sample_input} />
      </div>
    </div>
  );
}
