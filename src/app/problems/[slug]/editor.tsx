"use client";
import { useState } from "react";
import MonacoEditor from "@monaco-editor/react";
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

  async function go(mode: "run" | "submit") {
    setBusy(mode); setRes(null);
    try {
      const r = await fetch("/api/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, language: lang, code: codes[lang], mode, input }) });
      setRes(await r.json());
    } catch { setRes({ error: "request failed" }); }
    setBusy(null);
  }

  const verdict = res?.status === "accepted" ? "Accepted ✓" : res?.status === "wrong" ? `Wrong answer (first difference at test ${res.firstDiffCase} of ${res.total})`
    : res?.status === "tle" ? "Time limit exceeded" : res?.status === "error" ? (res.runStatus === "compile" ? "Compile error" : res.runStatus === "tle" ? "Time limit exceeded" : "Runtime error") : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-sm">
          {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
        <Button size="sm" variant="outline" disabled={!!busy} onClick={() => go("run")}>{busy === "run" ? "Running…" : "Run"}</Button>
        <Button size="sm" disabled={!!busy} onClick={() => go("submit")}>{busy === "submit" ? "Judging…" : "Submit"}</Button>
      </div>
      <div className="overflow-hidden rounded-md border">
        <MonacoEditor height="420px" theme="vs-dark" language={LANGS.find((l) => l.id === lang)!.monaco} value={codes[lang]}
          onChange={(v) => setCodes((c) => ({ ...c, [lang]: v ?? "" }))} options={{ minimap: { enabled: false }, fontSize: 14 }} />
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-muted-foreground">Custom input for Run</summary>
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={5} className="mt-2 w-full rounded-md border bg-background p-2 font-mono text-sm" />
      </details>
      {res && (
        <div className="space-y-2 rounded-md border p-3 text-sm">
          {res.error && <p className="text-red-400">{res.error}</p>}
          {verdict && <p className={res.status === "accepted" ? "font-medium text-green-400" : "font-medium text-red-400"}>{verdict}{res.mock ? " (mock runner)" : ""}</p>}
          {!verdict && !res.error && <p className="text-muted-foreground">{res.status === "ok" ? "Your code ran without errors." : `Run result: ${res.status}`}</p>}
          {res.stdout !== undefined && <><div className="text-muted-foreground">Output</div><pre className="whitespace-pre-wrap rounded bg-muted p-2">{res.stdout || "(empty)"}</pre></>}
          {res.expected !== undefined && res.stdout !== undefined && (res.stdout.trim() === res.expected.trim()
            ? <p className="font-medium text-green-400">✓ Output matches the sample. Press Submit to test against all cases.</p>
            : <p className="font-medium text-amber-400">✗ Output differs from the sample. Expected: <code>{res.expected}</code></p>)}
          {res.stderr && <pre className="whitespace-pre-wrap rounded bg-muted p-2 text-red-300">{res.stderr}</pre>}
        </div>
      )}
    </div>
  );
}
