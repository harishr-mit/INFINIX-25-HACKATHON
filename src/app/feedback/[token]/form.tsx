"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CATEGORIES, SCALE, TEXT_FIELDS } from "@/lib/experiences";

export function FeedbackForm({ token, company, role, round }: { token: string; company: string; role: string; round: string }) {
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [text, setText] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");
  const missing = CATEGORIES.filter(([k]) => !ratings[k]).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing) return setErr(`Please rate all 10 categories (${missing} left).`);
    setErr(""); setState("sending");
    try {
      const r = await fetch(`/api/feedback/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ratings, ...text }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? "Something went wrong."); setState("idle"); return; }
      setState("done");
    } catch { setErr("Network problem. Please try again."); setState("idle"); }
  }

  if (state === "done")
    return <div className="mx-auto max-w-md space-y-3 py-20 text-center"><div className="text-4xl text-green-400">✓</div><h1 className="text-xl font-semibold">Thank you!</h1><p className="text-sm text-muted-foreground">Your feedback has been sent to the candidate. You can close this page.</p></div>;

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6">
      <div>
        <div className="text-sm text-muted-foreground">PlacePrep · Interview feedback</div>
        <h1 className="text-2xl font-semibold">{company}: {role}</h1>
        <p className="text-sm text-muted-foreground">Round: {round}. No account needed. Rate the candidate honestly: 1 = {SCALE[0]}, 3 = {SCALE[2]}, 5 = {SCALE[4]}. This link works once.</p>
      </div>
      <div className="space-y-3">
        {CATEGORIES.map(([k, label, desc], i) => (
          <fieldset key={k} className="space-y-2 rounded-lg border p-4">
            <legend className="px-1 text-sm font-medium">{i + 1}. {label}</legend>
            <p className="text-sm text-muted-foreground">{desc}</p>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={ratings[k] === n} title={SCALE[n - 1]} onClick={() => setRatings({ ...ratings, [k]: n })}
                  className={`h-11 rounded-md border text-base font-medium transition ${ratings[k] === n ? "border-primary bg-primary text-primary-foreground shadow-[0_0_1rem_-0.2rem] shadow-primary" : "hover:border-primary/60 hover:bg-primary/10"}`}>{n}</button>
              ))}
            </div>
            <div className="h-4 text-xs text-muted-foreground">{ratings[k] ? SCALE[ratings[k] - 1] : ""}</div>
          </fieldset>
        ))}
      </div>
      {TEXT_FIELDS.map(([k, label]) => (
        <label key={k} className="block space-y-1 text-sm font-medium">{label} <span className="font-normal text-muted-foreground">(optional)</span>
          <textarea value={text[k] ?? ""} onChange={(e) => setText({ ...text, [k]: e.target.value })} maxLength={2000} rows={3} className="w-full rounded-lg border bg-background p-3 text-base font-normal" />
        </label>
      ))}
      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
      <Button type="submit" disabled={state === "sending"} className="h-11 w-full text-base">{state === "sending" ? "Sending…" : "Submit feedback"}</Button>
    </form>
  );
}
