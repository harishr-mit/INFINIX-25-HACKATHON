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

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background py-2">
        <h1 className="text-lg font-semibold">{title}</h1>
        <span className={`font-mono text-lg ${left < 60 ? "text-red-400" : ""}`}>{mm(left)}</span>
      </div>
      <ol className="space-y-4">
        {questions.map((q, i) => (
          <li key={i} className="space-y-2">
            <p className="text-sm font-medium">{i + 1}. {q.q}</p>
            {q.options.map((o, j) => (
              <label key={j} className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm hover:bg-muted/40">
                <input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))} /> {o}
              </label>
            ))}
          </li>
        ))}
      </ol>
      {err && <p className="text-sm text-red-400">{err}</p>}
      <Button onClick={() => finish(answers)} disabled={busy}>Submit ({answers.filter((a) => a !== null).length}/{questions.length} answered)</Button>
    </div>
  );
}
