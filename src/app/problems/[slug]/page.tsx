import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Editor } from "./editor";

export default async function Problem({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = await createClient();
  const { data: p } = await sb.from("problems").select("slug, title, difficulty, statement_md, sample_input, sample_output, starter_code, topics(slug, name)").eq("slug", slug).single();
  if (!p) notFound();
  const topic = p.topics as unknown as { slug: string; name: string } | null;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {topic && <Link href={`/dsa/${topic.slug}`} className="text-sm text-muted-foreground hover:underline">← {topic.name}</Link>}
        <h1 className="text-2xl font-semibold">{p.title} <span className="text-sm font-normal text-muted-foreground">{p.difficulty}</span></h1>
        {p.statement_md.split("\n\n").map((para: string, i: number) => (
          <p key={i} className="text-sm leading-relaxed">
            {para.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).map((s, j) =>
              s.startsWith("**") ? <strong key={j}>{s.slice(2, -2)}</strong>
              : s.startsWith("`") ? <code key={j} className="rounded bg-muted px-1">{s.slice(1, -1)}</code>
              : s.startsWith("*") ? <em key={j}>{s.slice(1, -1)}</em> : s)}
          </p>
        ))}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><div className="mb-1 text-muted-foreground">Sample input</div><pre className="rounded bg-muted p-2">{p.sample_input}</pre></div>
          <div><div className="mb-1 text-muted-foreground">Sample output</div><pre className="rounded bg-muted p-2">{p.sample_output}</pre></div>
        </div>
      </div>
      <Editor slug={p.slug} starter={p.starter_code} sampleInput={p.sample_input} />
    </div>
  );
}
