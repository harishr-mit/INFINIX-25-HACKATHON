"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, Send, Sparkles, Wand2 } from "lucide-react";
import type { CoachPlan } from "@/lib/ai/coach";

type Fix = { label: string; score: number; why: string };
const CHIPS = ["Am I ready for Amazon?", "Why is my CP score low?", "Plan my next 7 days"];

function Md({ text }: { text: string }) {
  const inline = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p));
  const out: ReactNode[] = []; let list: string[] = [];
  const flush = () => { if (list.length) out.push(<ul key={out.length} className="ml-4 list-disc space-y-0.5">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; };
  text.split("\n").forEach((l) => { const m = l.match(/^\s*[-*]\s+(.*)/); if (m) list.push(m[1]); else { flush(); if (l.trim()) out.push(<p key={out.length}>{inline(l)}</p>); } });
  flush();
  return <div className="space-y-2 text-sm leading-relaxed">{out}</div>;
}

const Badge = ({ src }: { src: string }) => <span className="rounded-full border border-white/15 px-2 py-0.5 text-xs text-muted-foreground">{src === "gemini" ? "Gemini" : "Quick plan"}</span>;

export function CoachBoard({ initialPlan, auto, fix, readiness }: { initialPlan: CoachPlan; auto: boolean; fix: Fix[]; readiness: ReactNode }) {
  const [plan, setPlan] = useState(initialPlan);
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<{ role: "me" | "ai"; text: string; src?: string }[]>([]);
  const [q, setQ] = useState(""); const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const post = async (body: object) => {
    const r = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error ?? "Request failed");
    return j;
  };
  const generate = async () => { setBusy(true); try { setPlan((await post({ plan: true })).plan); } catch (e) { setMsgs((m) => [...m, { role: "ai", text: (e as Error).message }]); } setBusy(false); };
  const started = useRef(false);
  useEffect(() => { if (auto && !started.current) { started.current = true; void generate(); } });
  const ask = async (text: string) => {
    if (!text.trim() || thinking) return;
    setMsgs((m) => [...m, { role: "me", text }]); setQ(""); setThinking(true);
    try { const j = await post({ message: text }); setMsgs((m) => [...m, { role: "ai", text: j.answer, src: j.source }]); }
    catch (e) { setMsgs((m) => [...m, { role: "ai", text: (e as Error).message }]); }
    setThinking(false); setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  return (
    <div className="space-y-4">
      <section className="glass fade-up flex flex-wrap items-center gap-5 p-5">
        {readiness}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">Your plan</h2><Badge src={plan.source} /></div>
          <p className="mt-1 text-sm text-muted-foreground">{plan.summary}</p>
        </div>
        <button onClick={generate} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
          <Sparkles className={`size-4 ${busy ? "animate-pulse" : ""}`} />{busy ? "Thinking..." : "Regenerate plan"}
        </button>
      </section>

      {plan.warnings.length > 0 && (
        <div className="flex gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" /><ul className="space-y-1">{plan.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
      )}

      <div className="relative">
      {busy && <div className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-background/50 backdrop-blur-[2px]"><span className="glass flex items-center gap-2 px-4 py-2 text-sm"><Sparkles className="size-4 animate-pulse text-primary" />Coach is thinking…</span></div>}
      <div className={`grid gap-4 lg:grid-cols-3 ${busy ? "animate-pulse" : ""}`}>
        <section className="glass fade-up p-4 lg:col-span-1">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground"><Wand2 className="size-4 text-primary" />What should I fix next?</h3>
          <ol className="space-y-3">
            {fix.map((f, i) => (
              <li key={f.label} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/20 text-xs font-semibold text-primary">{i + 1}</span>
                <div className="text-sm"><div className="font-medium">{f.label} <span className="text-muted-foreground">({f.score}/100)</span></div><div className="text-xs text-muted-foreground">{f.why}</div></div></li>
            ))}
          </ol>
          <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
            {plan.focus.map((f) => (
              <div key={f.topic} className="text-sm"><div className="font-medium">{f.topic}</div><div className="text-xs text-muted-foreground">{f.why}</div>
                <ul className="mt-1 ml-4 list-disc text-xs">{f.actions.map((a, i) => <li key={i}>{a}</li>)}</ul></div>
            ))}
          </div>
        </section>
        <section className="grid gap-2 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-4">
          {plan.week.map((d, i) => (
            <div key={d.day} className="glass lift fade-up p-3" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">{d.day}</div>
              <ul className="space-y-1.5 text-sm">{d.tasks.map((t, j) => <li key={j} className="flex gap-1.5"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent-foreground/60" />{t}</li>)}</ul>
            </div>
          ))}
        </section>
      </div>
      </div>

      <section className="glass fade-up p-4">
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">Ask your coach</h3>
        <div className="mb-3 flex flex-wrap gap-2">{CHIPS.map((c) => <button key={c} onClick={() => ask(c)} className="rounded-full border border-white/15 px-3 py-1 text-xs transition hover:bg-white/10">{c}</button>)}</div>
        <div className="max-h-96 space-y-3 overflow-y-auto">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "me" ? "ml-auto w-fit max-w-[85%] rounded-2xl bg-primary/20 px-3 py-2 text-sm" : "max-w-[90%] rounded-2xl bg-white/5 px-3 py-2"}>
              {m.role === "me" ? m.text : <><Md text={m.text} />{m.src && <div className="mt-2"><Badge src={m.src} /></div>}</>}
            </div>
          ))}
          {thinking && <div className="flex w-fit gap-1 rounded-2xl bg-white/5 px-3 py-3">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 120}ms` }} />)}</div>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="mt-3 flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Ask about your stats, a company, or your plan..." className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-primary" />
          <button disabled={thinking || !q.trim()} aria-label="Send" className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground disabled:opacity-50"><Send className="size-4" /></button>
        </form>
      </section>
    </div>
  );
}
