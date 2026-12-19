"use client";
import { useEffect, useRef, useState } from "react";
import MonacoEditor from "@monaco-editor/react";
import { Play, Send, Loader2, ChevronUp, ChevronDown, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

const LANGS = [
  { id: "python", label: "Python", monaco: "python" },
  { id: "javascript", label: "JavaScript", monaco: "javascript" },
  { id: "java", label: "Java", monaco: "java" },
  { id: "cpp", label: "C++", monaco: "cpp" },
];

type Res = { status?: string; stdout?: string; stderr?: string; runStatus?: string; expected?: string; total?: number; firstDiffCase?: number; mock?: boolean; error?: string };

export function Editor({ slug, starter, sampleInput }: { slug: string; starter: Record<string, string>; sampleInput: string }) {
  const [lang, setLang] = useState("python");
  const [codes, setCodes] = useState<Record<string, string>>(starter);
  const [input, setInput] = useState(sampleInput);
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [tab, setTab] = useState<"case" | "result">("case");
  const [open, setOpen] = useState(false);
  const goRef = useRef<(m: "run" | "submit") => void>(() => {});

  async function go(mode: "run" | "submit") {
    setBusy(mode); setRes(null); setTab("result"); setOpen(true);
    try {
      const r = await fetch("/api/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, language: lang, code: codes[lang], mode, input }) });
      setRes(await r.json());
    } catch { setRes({ error: "Request failed. Check your connection and try again." }); }
    setBusy(null);
  }
  useEffect(() => { goRef.current = go; });
  // Ctrl/Cmd+Enter runs, like LeetCode
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); goRef.current("run"); } };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, []);

  const bad = "bg-destructive/15 text-destructive";
  const verdict: [string, string] | null = res?.status === "accepted" ? ["Accepted", "bg-success/15 text-success"] : res?.status === "wrong" ? ["Wrong answer", bad]
    : res?.status === "tle" ? ["Time limit exceeded", "bg-warning/15 text-warning"] : res?.status === "error" ? [res.runStatus === "compile" ? "Compile error" : res.runStatus === "tle" ? "Time limit exceeded" : "Runtime error", bad] : null;
  const matches = res?.expected !== undefined && res.stdout !== undefined && res.stdout.trim() === res.expected.trim();
  const VIcon = !verdict ? null : res?.status === "accepted" ? CheckCircle2 : res?.status === "tle" ? Clock : XCircle;

  const tabBtn = (t: "case" | "result", label: string) => (
    <button type="button" onClick={() => { setTab(t); setOpen(true); }} aria-pressed={tab === t}
      className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</button>
  );

  return (
    <div className="flex min-h-0 flex-col gap-3 lg:h-full">
      {/* code editor card: takes all spare height */}
      <section className="glass flex min-h-[22rem] flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-white/[0.03] px-3 py-1.5">
          <span className="text-sm font-medium text-muted-foreground">&lt;/&gt; Code</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language" className="ml-1 h-8 rounded-md border border-transparent bg-transparent px-2 text-sm hover:border-primary/50">
            {LANGS.map((l) => <option key={l.id} value={l.id} className="bg-popover">{l.label}</option>)}
          </select>
          <button type="button" onClick={() => setCodes((c) => ({ ...c, [lang]: starter[lang] }))} className="ml-auto text-xs text-muted-foreground hover:text-foreground" title="Restore the starter code for this language">Reset</button>
        </div>
        <div className="min-h-0 flex-1">
          <MonacoEditor height="100%" theme="vs-dark" language={LANGS.find((l) => l.id === lang)!.monaco} value={codes[lang]}
            onChange={(v) => setCodes((c) => ({ ...c, [lang]: v ?? "" }))} loading={<span className="text-sm text-muted-foreground">Loading editor…</span>}
            options={{ minimap: { enabled: false }, fontSize: 14, scrollBeyondLastLine: false, automaticLayout: true, padding: { top: 12 }, tabSize: 4 }} />
        </div>
      </section>

      {/* console: collapsed to one bar until used; Run + Submit always visible */}
      <section className="glass flex shrink-0 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center gap-2 px-1 pr-3">
          {tabBtn("case", "Testcase")}{tabBtn("result", "Test result")}
          {verdict && VIcon && !open && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${verdict[1]}`}><VIcon className="size-3.5" />{verdict[0]}</span>}
          <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "Collapse console" : "Expand console"} aria-expanded={open} className="ml-1 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-white/10 hover:text-foreground">{open ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}</button>
          <div className="ml-auto flex items-center gap-2 py-1.5">
            <Button size="sm" variant="outline" disabled={!!busy} onClick={() => go("run")} className="h-8 px-4"><Play className="size-3.5" /> {busy === "run" ? "Running…" : "Run"}</Button>
            <Button size="sm" disabled={!!busy} onClick={() => go("submit")} className="h-8 px-4"><Send className="size-3.5" /> {busy === "submit" ? "Judging…" : "Submit"}</Button>
          </div>
        </div>
        {open && <div className="h-44 overflow-y-auto border-t border-white/10 p-3 text-sm">
          {tab === "case" ? (
            <label className="block space-y-1"><span className="text-xs text-muted-foreground">Input used by Run (starts as the sample)</span>
              <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} spellCheck={false} className="w-full rounded-md border border-white/10 bg-background/60 p-2 font-mono text-sm" /></label>
          ) : busy ? (
            <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {busy === "run" ? "Running your code…" : "Judging against all test cases…"}</p>
          ) : !res ? (
            <p className="text-muted-foreground">Press <b className="text-foreground">Run</b> (Ctrl+Enter) to test on the sample, or <b className="text-foreground">Submit</b> to judge against all test cases.</p>
          ) : (
            <div className="space-y-2">
              {res.error && <p className="text-destructive">{res.error}</p>}
              {verdict && VIcon && <p className="flex flex-wrap items-center gap-3"><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-semibold ${verdict[1]}`}><VIcon className="size-4" />{verdict[0]}</span>{res.status === "wrong" && res.firstDiffCase ? <span className="text-sm text-muted-foreground">first difference at test {res.firstDiffCase} of {res.total}</span> : res.status === "accepted" && res.total ? <span className="text-sm text-muted-foreground">{res.total}/{res.total} tests passed</span> : null}</p>}
              {!verdict && !res.error && res.expected !== undefined && <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-semibold ${matches ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}>{matches ? "Sample passed" : "Sample differs"}</p>}
              {!verdict && !res.error && res.expected === undefined && <p className="font-medium text-muted-foreground">{res.status === "ok" ? "Ran without errors" : `Result: ${res.status}`}</p>}
              {res.stdout !== undefined && <div><div className="text-xs text-muted-foreground">Your output</div><pre className="whitespace-pre-wrap rounded-md bg-white/[0.06] p-2 font-mono">{res.stdout || "(empty)"}</pre></div>}
              {res.expected !== undefined && !matches && <div><div className="text-xs text-muted-foreground">Expected</div><pre className="whitespace-pre-wrap rounded-md bg-white/[0.06] p-2 font-mono">{res.expected}</pre></div>}
              {res.stderr && <pre className="whitespace-pre-wrap rounded-md bg-white/[0.06] p-2 font-mono text-destructive">{res.stderr}</pre>}
              {res.mock && <p className="text-xs text-muted-foreground">Demo mode: results are simulated.</p>}
            </div>
          )}
        </div>}
      </section>
    </div>
  );
}
