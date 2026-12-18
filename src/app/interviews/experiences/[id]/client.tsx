"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveNotes } from "../actions";

export function CopyLink({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const url = typeof window === "undefined" ? "" : `${location.origin}/feedback/${token}`;
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input readOnly value={url || `/feedback/${token}`} onFocus={(e) => e.currentTarget.select()} aria-label="Feedback link" className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-3 font-mono text-sm" />
      <Button type="button" onClick={async () => { await navigator.clipboard.writeText(`${location.origin}/feedback/${token}`); setDone(true); setTimeout(() => setDone(false), 2000); }}>{done ? "Copied ✓" : "Copy link"}</Button>
    </div>
  );
}

/** Black "sheet of paper": private notes, saved on demand with a confirmation. */
export function Notes({ id, initial }: { id: number; initial: string }) {
  const [body, setBody] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = body !== initial && !msg?.ok;
  const save = () => start(async () => {
    const r = await saveNotes(id, body);
    setMsg(r.ok ? { ok: true, text: `Saved ✓ ${new Date(r.at!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` } : { ok: false, text: r.error ?? "Could not save." });
  });
  return (
    <div className="space-y-2">
      <textarea value={body} onChange={(e) => { setBody(e.target.value); setMsg(null); }} rows={12} maxLength={20000} placeholder="Write what was asked, what went well, what to fix before next time…" aria-label="Private notes"
        className="w-full resize-y rounded-lg border border-white/10 bg-[#07070a] p-4 font-mono text-[0.95rem] leading-8 text-zinc-100 shadow-inner outline-none placeholder:text-zinc-600 focus:border-primary/60 [background-image:repeating-linear-gradient(transparent,transparent_calc(2rem-1px),rgba(255,255,255,0.05)_calc(2rem-1px),rgba(255,255,255,0.05)_2rem)] [background-attachment:local]" />
      <div className="flex items-center gap-3">
        <Button type="button" onClick={save} disabled={pending || !dirty && !!msg?.ok}>{pending ? "Saving…" : "Save notes"}</Button>
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</span>}
        <span className="ml-auto text-xs text-muted-foreground">Private: only you can see this.</span>
      </div>
    </div>
  );
}
