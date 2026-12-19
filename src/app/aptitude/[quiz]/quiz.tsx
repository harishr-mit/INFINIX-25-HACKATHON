"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Ring, StatCard } from "@/components/kit";
import { fmtDur } from "@/app/dsa/parts";
import { submitQuiz, type QuizResult } from "./actions";

type Q = { q: string; options: string[] };

export function Quiz({ id, title, limit, questions }: { id: number; title: string; limit: number; questions: Q[] }) {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [left, setLeft] = useState(limit);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [cur, setCur] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const t0 = useRef(0);
  const sent = useRef(false);

  const finish = useCallback(async (a: (number | null)[]) => {
    if (sent.current) return;
    sent.current = true; setBusy(true);
    try { setResult(await submitQuiz(id, a, (Date.now() - t0.current) / 1000)); }
    catch (e) { sent.current = false; setBusy(false); setErr(e instanceof Error ? e.message : "failed to submit"); }
  }, [id]);

  const latest = useRef(answers);
  useEffect(() => { latest.current = answers; }, [answers]);
  useEffect(() => {
    if (!started || result) return;
    const iv = setInterval(() => {
      const l = Math.max(0, limit - Math.round((Date.now() - t0.current) / 1000));
      setLeft(l);
      if (l === 0) finish(latest.current);
    }, 500);
    return () => clearInterval(iv);
  }, [started, result, limit, finish]);

  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  if (!started)
    return (
      <div className="glass fade-up mx-auto max-w-xl space-y-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{questions.length} questions · {fmtDur(limit)}. The timer starts when you press Start and the quiz submits itself at 0:00.</p>
        <Button size="lg" onClick={() => { t0.current = Date.now(); setStarted(true); }}>Start</Button>
      </div>
    );

  if (result) {
    const pct = Math.round((result.score / result.total) * 100), skipped = answers.filter((x) => x === null).length, wrong = result.total - result.score - skipped;
    return (
      <div className="space-y-5">
        <div className="glass fade-up flex flex-wrap items-center gap-6 p-5">
          <Ring value={pct} size={110} stroke={10} color={pct >= 70 ? "success" : pct >= 40 ? "warning" : "danger"}><span className="text-2xl font-semibold tabular-nums">{pct}%</span></Ring>
          <div className="min-w-0 flex-1"><h1 className="text-2xl font-semibold">{title}</h1><p className="text-sm text-muted-foreground">{result.score} of {result.total} correct in {fmtDur(result.taken)}</p></div>
          <Button variant="outline" onClick={() => location.reload()}>Try again</Button>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Correct" value={result.score} />
          <StatCard label="Wrong" value={wrong} />
          <StatCard label="Skipped" value={skipped} />
          <StatCard label="Avg time per question" value={fmtDur(result.taken / result.total)} />
        </div>
        <ol className="space-y-3">
          {questions.map((q, i) => {
            const ok = answers[i] === result.key[i];
            return (
              <li key={i} className={`glass p-4 text-sm ${ok ? "border-success/30" : ""}`}>
                <p className="mb-3 flex items-start gap-2 font-medium"><span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${ok ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"}`}>{ok ? <Check className="size-3" /> : <X className="size-3" />}</span>{i + 1}. {q.q}</p>
                <div className="space-y-1.5">
                  {q.options.map((o, j) => (
                    <div key={j} className={`flex items-center gap-2 rounded-md border px-3 py-1.5 ${j === result.key[i] ? "border-success/40 bg-success/10 text-success" : j === answers[i] ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-transparent text-muted-foreground"}`}>
                      <span className="w-4 text-xs">{String.fromCharCode(65 + j)}</span><span className="flex-1">{o}</span>
                      {j === result.key[i] ? <span className="text-xs">Correct answer</span> : j === answers[i] ? <span className="text-xs">Your answer</span> : null}
                    </div>
                  ))}
                </div>
                {answers[i] === null && <div className="mt-2 text-xs text-muted-foreground">Not answered</div>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const q = questions[cur];
  const done = answers.filter((x) => x !== null).length;
  const pick = (j: number) => setAnswers((a) => a.map((x, k) => (k === cur ? j : x)));
  const btn = "rounded-lg border px-4 py-2 text-sm transition hover:bg-muted/50 disabled:opacity-40";
  return (
    <div className="space-y-4">
      <div className="glass flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-white/8 px-2.5 py-1 text-sm font-medium">{title}</span>
          <span className="text-sm text-muted-foreground">Question {cur + 1} of {questions.length}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 font-mono text-lg tabular-nums ${left < 60 ? "text-destructive" : ""}`}><Clock className="size-4" />{mm(left)}</span>
          <Button onClick={() => (done < questions.length && !confirming ? setConfirming(true) : finish(answers))} disabled={busy}>{confirming ? "Yes, submit" : "Submit session"}</Button>
        </div>
      </div>
      <div className="space-y-1" role="progressbar" aria-label="Time left" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={left}>
        <div className="h-2 overflow-hidden rounded-full bg-white/8"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${(left / limit) * 100}%`, background: left / limit < 0.2 ? "var(--destructive)" : left / limit < 0.5 ? "var(--warning)" : "var(--success)" }} /></div>
        <div className="flex justify-between text-xs text-muted-foreground"><span>Time left</span><span>{done} of {questions.length} answered</span></div>
      </div>
      {confirming && <p className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-2 text-sm">{questions.length - done} {questions.length - done === 1 ? "question" : "questions"} unanswered. Press “Yes, submit” to finish anyway, or <button className="underline" onClick={() => setConfirming(false)}>keep going</button>.</p>}
      <div className="grid gap-4 md:grid-cols-[1fr_200px]">
        <div className="space-y-4">
          <div className="glass space-y-3 p-5">
            <p className="text-lg font-medium">{q.q}</p>
            {q.options.map((o, j) => (
              <button key={j} onClick={() => pick(j)} className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${answers[cur] === j ? "border-primary bg-primary/10" : "border-white/10 hover:bg-white/[0.06]"}`}>
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${answers[cur] === j ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{String.fromCharCode(65 + j)}</span>{o}
              </button>
            ))}
            {answers[cur] !== null && <button className="text-xs text-muted-foreground underline" onClick={() => setAnswers((a) => a.map((x, k) => (k === cur ? null : x)))}>Clear answer</button>}
          </div>
          <div className="flex items-center justify-between">
            <button className={btn} disabled={cur === 0} onClick={() => setCur(cur - 1)}>Previous</button>
            <span className="text-sm text-muted-foreground">{done} of {questions.length} answered</span>
            <button className={btn} disabled={cur === questions.length - 1} onClick={() => setCur(cur + 1)}>Next</button>
          </div>
        </div>
        <div className="glass self-start p-3">
          <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Questions</div>
          <div className="grid grid-cols-5 gap-1.5">
            {questions.map((_, i) => (
              <button key={i} onClick={() => setCur(i)} className={`aspect-square rounded-md border text-xs ${i === cur ? "border-primary ring-1 ring-primary" : ""} ${answers[i] !== null ? "bg-primary/20" : "text-muted-foreground"}`}>{i + 1}</button>
            ))}
          </div>
          <div className="mt-3 flex gap-3 text-[11px] text-muted-foreground"><span><i className="mr-1 inline-block size-2 rounded-sm bg-primary/40" />answered</span><span><i className="mr-1 inline-block size-2 rounded-sm border" />open</span></div>
        </div>
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
