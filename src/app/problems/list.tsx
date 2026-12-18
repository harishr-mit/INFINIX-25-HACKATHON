"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PracticeTabs } from "@/components/practice-tabs";

type Row = { slug: string; title: string; difficulty: "easy" | "medium" | "hard"; topic: number; status: "solved" | "attempted" | "todo" };
const color = { easy: "text-green-400", medium: "text-yellow-400", hard: "text-red-400" } as const;
const sel = "rounded-md border bg-background px-2 py-1.5 text-sm";

export function ProblemList({ rows, topics, daily, solvedCount }: { rows: Row[]; topics: { id: number; slug: string; name: string }[]; daily: Row | null; solvedCount: number }) {
  const router = useRouter();
  const [q, setQ] = useState(""), [diff, setDiff] = useState(""), [topic, setTopic] = useState(""), [status, setStatus] = useState("");
  const [stars, setStars] = useState<string[]>([]);
  // shortcut: bookmarks live in localStorage (per browser, not per account); move to a DB table if they must sync across devices
  useEffect(() => { setStars(JSON.parse(localStorage.getItem("starred-problems") || "[]")); }, []);
  const toggle = (slug: string) => setStars((s) => {
    const n = s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug];
    localStorage.setItem("starred-problems", JSON.stringify(n)); return n;
  });
  const shown = useMemo(() => rows.filter((r) =>
    (!q || r.title.toLowerCase().includes(q.toLowerCase())) && (!diff || r.difficulty === diff) && (!topic || r.topic === +topic) &&
    (!status || (status === "starred" ? stars.includes(r.slug) : r.status === status))), [rows, q, diff, topic, status, stars]);
  const tname = (id: number) => topics.find((t) => t.id === id)?.name ?? "";
  const reset = q || diff || topic || status;

  return (
    <div className="max-w-5xl space-y-4">
      <PracticeTabs active="all" />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Problems</h1>
        <span className="text-sm text-muted-foreground">{solvedCount}/{rows.length} solved · <Link href="/dsa" className="underline">topic roadmaps</Link></span>
      </div>
      {daily && (
        <Link href={`/problems/${daily.slug}`} className="flex items-center justify-between rounded-lg border bg-muted/30 p-3 hover:bg-muted/50">
          <span className="text-sm"><span className="mr-2 text-muted-foreground">Problem of the day</span><span className="font-medium">{daily.title}</span></span>
          <span className={`text-sm ${color[daily.difficulty]}`}>{daily.difficulty}</span>
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search problems" className={`${sel} min-w-48 flex-1`} />
        <select value={diff} onChange={(e) => setDiff(e.target.value)} className={sel}><option value="">Difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className={sel}><option value="">Topic</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel}><option value="">Status</option><option value="todo">Todo</option><option value="attempted">Attempted</option><option value="solved">Solved</option><option value="starred">★ Starred</option></select>
        {reset && <Button size="sm" variant="ghost" onClick={() => { setQ(""); setDiff(""); setTopic(""); setStatus(""); }}>Reset</Button>}
        <Button size="sm" variant="outline" disabled={!shown.length} onClick={() => router.push(`/problems/${shown[Math.floor(Math.random() * shown.length)].slug}`)}>🎲 Pick random</Button>
      </div>
      <div className="overflow-hidden rounded-lg border text-sm">
        {shown.map((r, i) => (
          <div key={r.slug} className={`flex items-center gap-3 px-3 py-2 hover:bg-muted/40 ${i % 2 ? "bg-muted/20" : ""}`}>
            <span className="w-5 text-center" title={r.status}>{r.status === "solved" ? <span className="text-green-400">✓</span> : r.status === "attempted" ? <span className="text-yellow-400">●</span> : ""}</span>
            <Link href={`/problems/${r.slug}`} className="flex-1 truncate font-medium hover:underline">{r.title}</Link>
            <span className="hidden w-44 truncate text-muted-foreground sm:block">{tname(r.topic)}</span>
            <span className={`w-16 capitalize ${color[r.difficulty]}`}>{r.difficulty}</span>
            <button onClick={() => toggle(r.slug)} aria-label={stars.includes(r.slug) ? "Remove bookmark" : "Bookmark"} className={stars.includes(r.slug) ? "text-yellow-400" : "text-muted-foreground hover:text-foreground"}>{stars.includes(r.slug) ? "★" : "☆"}</button>
          </div>
        ))}
        {!shown.length && <p className="p-6 text-center text-muted-foreground">No problems match.</p>}
      </div>
      <p className="text-xs text-muted-foreground">{shown.length} shown</p>
    </div>
  );
}
