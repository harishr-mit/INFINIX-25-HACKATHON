"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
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
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{questions.length} questions · {mm(limit)} · the timer starts when you press Start and the quiz submits itself at 0:00.</p>
        <Button onClick={() => { t0.current = Date.now(); setStarted(true); }}>Start</Button>
      </div>
    );

  if (result)
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">{title}: result</h1>
        <p className="text-lg"><span className="font-semibold">{result.score}/{result.total}</span> ({Math.round((result.score / result.total) * 100)}%) in {mm(result.taken)}</p>
        <ol className="space-y-3">
          {questions.map((q, i) => (
            <li key={i} className="rounded-lg border p-3 text-sm">
              <p className="mb-2 font-medium">{i + 1}. {q.q}</p>
              {q.options.map((o, j) => (
                <div key={j} className={j === result.key[i] ? "text-green-400" : j === answers[i] ? "text-red-400" : "text-muted-foreground"}>
                  {j === result.key[i] ? "✓" : j === answers[i] ? "✗" : "·"} {o}
                </div>
              ))}
              {answers[i] === null && <div className="text-muted-foreground">(not answered)</div>}
            </li>
          ))}
        </ol>
        <Button variant="outline" onClick={() => location.reload()}>Try again</Button>
      </div>
    );

  const q = questions[cur];
  const done = answers.filter((x) => x !== null).length;
  const pick = (j: number) => setAnswers((a) => a.map((x, k) => (k === cur ? j : x)));
  const btn = "rounded-lg border px-4 py-2 text-sm transition hover:bg-muted/50 disabled:opacity-40";
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center justify-between rounded-xl border bg-card px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-muted px-2.5 py-1 text-sm font-medium">{title}</span>
          <span className="text-sm text-muted-foreground">Question {cur + 1} of {questions.length}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`font-mono text-lg tabular-nums ${left < 60 ? "text-red-400" : ""}`}>⏱ {mm(left)}</span>
          <Button onClick={() => (done < questions.length && !confirming ? setConfirming(true) : finish(answers))} disabled={busy}>{confirming ? "Yes, submit" : "Submit session"}</Button>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${((cur + 1) / questions.length) * 100}%` }} /></div>
      {confirming && <p className="rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-4 py-2 text-sm">{questions.length - done} question(s) unanswered. Press “Yes, submit” to finish anyway, or <button className="underline" onClick={() => setConfirming(false)}>keep going</button>.</p>}
      <div className="grid gap-4 md:grid-cols-[1fr_200px]">
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border bg-card p-5">
            <p className="text-lg font-medium">{q.q}</p>
            {q.options.map((o, j) => (
              <button key={j} onClick={() => pick(j)} className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${answers[cur] === j ? "border-primary bg-primary/10" : "hover:bg-muted/40"}`}>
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
        <div className="self-start rounded-xl border bg-card p-3">
          <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Questions</div>
          <div className="grid grid-cols-5 gap-1.5">
            {questions.map((_, i) => (
              <button key={i} onClick={() => setCur(i)} className={`aspect-square rounded-md border text-xs ${i === cur ? "border-primary ring-1 ring-primary" : ""} ${answers[i] !== null ? "bg-primary/20" : "text-muted-foreground"}`}>{i + 1}</button>
            ))}
          </div>
          <div className="mt-3 flex gap-3 text-[11px] text-muted-foreground"><span><i className="mr-1 inline-block size-2 rounded-sm bg-primary/40" />answered</span><span><i className="mr-1 inline-block size-2 rounded-sm border" />open</span></div>
        </div>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}
    </div>
  );
}
