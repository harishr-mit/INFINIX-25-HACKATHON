import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Editor } from "./editor";
import { LeftTabs } from "./tabs";

const color = { easy: "text-green-400", medium: "text-yellow-400", hard: "text-red-400" } as const;
const verdict: Record<string, [string, string]> = { accepted: ["Accepted", "text-green-400"], wrong: ["Wrong Answer", "text-red-400"], error: ["Runtime/Compile Error", "text-red-400"], tle: ["Time Limit Exceeded", "text-yellow-400"] };

export default async function Problem({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("problems").select("id, slug, title, difficulty, topic_id, roadmap_step, statement_md, sample_input, sample_output, starter_code, topics(slug, name)").eq("slug", slug).single();
  if (!p) notFound();
  const topic = p.topics as unknown as { slug: string; name: string } | null;
  const [{ data: subs }, { data: siblings }] = await Promise.all([
    sb.from("submissions").select("id, language, code, status, created_at").eq("user_id", user!.id).eq("problem_id", p.id).order("created_at", { ascending: false }).limit(30),
    sb.from("problems").select("slug, title").eq("topic_id", p.topic_id).order("roadmap_step"),
  ]);
  const idx = (siblings ?? []).findIndex((s) => s.slug === slug);
  const prev = siblings?.[idx - 1], next = siblings?.[idx + 1];
  const [body, hintText] = p.statement_md.split("\n\n::hints::\n");
  const hints = hintText ? hintText.split("\n") : [];
  const md = (s: string) => s.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).map((x, j) =>
    x.startsWith("**") ? <strong key={j}>{x.slice(2, -2)}</strong>
    : x.startsWith("`") ? <code key={j} className="rounded bg-muted px-1">{x.slice(1, -1)}</code>
    : x.startsWith("*") && x.length > 2 ? <em key={j}>{x.slice(1, -1)}</em> : x);

  const desc = (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{p.roadmap_step}. {p.title}</h1>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className={`rounded-full bg-muted px-2.5 py-0.5 capitalize ${color[p.difficulty as keyof typeof color]}`}>{p.difficulty}</span>
        {topic && <Link href={`/dsa/${topic.slug}`} className="rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground hover:text-foreground">{topic.name}</Link>}
      </div>
      {body.split("\n\n").map((para: string, i: number) => <p key={i} className="text-sm leading-relaxed">{md(para)}</p>)}
      <div>
        <div className="mb-1 text-sm font-medium">Example 1</div>
        <div className="space-y-2 rounded-md border-l-2 bg-muted/40 p-3 text-sm">
          <div><span className="text-muted-foreground">Input:</span><pre className="mt-1 whitespace-pre-wrap font-mono">{p.sample_input}</pre></div>
          <div><span className="text-muted-foreground">Output:</span><pre className="mt-1 whitespace-pre-wrap font-mono">{p.sample_output}</pre></div>
        </div>
      </div>
      {hints.map((h: string, i: number) => (
        <details key={i} className="rounded-md border px-3 py-2 text-sm"><summary className="cursor-pointer text-muted-foreground">Hint {i + 1}</summary><p className="mt-2">{md(h)}</p></details>
      ))}
      <div className="flex justify-between border-t pt-3 text-sm">
        {prev ? <Link href={`/problems/${prev.slug}`} className="text-muted-foreground hover:text-foreground">← {prev.title}</Link> : <span />}
        {next ? <Link href={`/problems/${next.slug}`} className="text-muted-foreground hover:text-foreground">{next.title} →</Link> : <span />}
      </div>
    </div>
  );
  const subsView = subs?.length ? (
    <div className="divide-y rounded-md border text-sm">
      {subs.map((s) => (
        <details key={s.id} className="px-3 py-2">
          <summary className="flex cursor-pointer items-center justify-between gap-3">
            <span className={`font-medium ${verdict[s.status]?.[1]}`}>{verdict[s.status]?.[0] ?? s.status}</span>
            <span className="text-muted-foreground">{s.language} · {new Date(s.created_at).toLocaleString()}</span>
          </summary>
          <pre className="mt-2 max-h-72 overflow-auto rounded bg-muted p-2 text-xs">{s.code}</pre>
        </details>
      ))}
    </div>
  ) : <p className="text-sm text-muted-foreground">No submissions yet. Write a solution and hit Submit.</p>;

  return (
    <div className="space-y-2">
      <Link href="/problems" className="text-sm text-muted-foreground hover:underline">← All problems</Link>
      <div className="grid gap-6 lg:grid-cols-2">
        <LeftTabs desc={desc} subs={subsView} count={subs?.length ?? 0} />
        <Editor slug={p.slug} starter={p.starter_code} sampleInput={p.sample_input} />
      </div>
    </div>
  );
}
