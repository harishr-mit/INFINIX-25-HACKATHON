"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [lang, setLang] = useState("python");
  const [codes, setCodes] = useState<Record<string, string>>(starter);
  const [inputs, setInputs] = useState<string[]>([sampleInput]); // case 1 = sample (has expected output); the rest are custom
  const [active, setActive] = useState(0);
  const [results, setResults] = useState<(Res | null)[]>([]);
  const [sub, setSub] = useState<Res | null>(null);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);

  const call = (body: object): Promise<Res> =>
    fetch("/api/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, language: lang, code: codes[lang], ...body }) })
      .then((r) => r.json()).catch(() => ({ error: "request failed" }));

  async function run() {
    setBusy("run"); setSub(null); setResults([]);
    // case 1 sends no input so the API returns the sample's expected output
    setResults(await Promise.all(inputs.map((inp, i) => call({ mode: "run", input: i === 0 ? "" : inp }))));
    setBusy(null);
  }
  async function submit() {
    setBusy("submit"); setResults([]); setSub(null);
    setSub(await call({ mode: "submit", input: "" }));
    setBusy(null); router.refresh(); // refreshes the Submissions tab
  }

  const passed = (r: Res | null | undefined) => r && r.status === "ok" && (r.expected === undefined || r.stdout?.trim() === r.expected.trim());
  const verdict = sub?.status === "accepted" ? "Accepted" : sub?.status === "wrong" ? `Wrong Answer — first difference at test ${sub.firstDiffCase} of ${sub.total}`
    : sub?.status === "tle" ? "Time Limit Exceeded" : sub?.status === "error" ? (sub.runStatus === "compile" ? "Compile Error" : sub.runStatus === "tle" ? "Time Limit Exceeded" : "Runtime Error") : null;
  const cur = results[active];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-sm">
          {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" disabled={!!busy} onClick={run}>{busy === "run" ? "Running…" : "▶ Run"}</Button>
          <Button size="sm" disabled={!!busy} onClick={submit}>{busy === "submit" ? "Judging…" : "Submit"}</Button>
        </div>
      </div>
      <div className="overflow-hidden rounded-md border">
        <MonacoEditor height="380px" theme="vs-dark" language={LANGS.find((l) => l.id === lang)!.monaco} value={codes[lang]}
          onChange={(v) => setCodes((c) => ({ ...c, [lang]: v ?? "" }))} options={{ minimap: { enabled: false }, fontSize: 14 }} />
      </div>

      {sub && (
        <div className="space-y-2 rounded-md border p-3 text-sm">
          {sub.error && <p className="text-red-400">{sub.error}</p>}
          {verdict && <p className={`text-base font-semibold ${sub.status === "accepted" ? "text-green-400" : "text-red-400"}`}>{verdict}{sub.mock ? " (mock runner)" : ""}</p>}
          {sub.status === "accepted" && <p className="text-muted-foreground">{sub.total}/{sub.total} testcases passed</p>}
          {sub.stderr && <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-red-300">{sub.stderr}</pre>}
        </div>
      )}

      <div className="rounded-md border p-3 text-sm">
        <div className="mb-3 flex flex-wrap items-center gap-1">
          {inputs.map((_, i) => (
            <button key={i} onClick={() => setActive(i)} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 ${active === i ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted/50"}`}>
              {results[i] && <span className={`size-1.5 rounded-full ${passed(results[i]) ? "bg-green-400" : "bg-red-400"}`} />}
              {i === 0 ? "Case 1 (sample)" : `Custom ${i}`}
            </button>
          ))}
          {inputs.length < 6 && <button onClick={() => { setInputs((x) => [...x, sampleInput]); setActive(inputs.length); }} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted/50" aria-label="Add custom testcase">+</button>}
          {active > 0 && <button onClick={() => { setInputs((x) => x.filter((_, i) => i !== active)); setResults([]); setActive(0); }} className="ml-auto text-xs text-muted-foreground hover:text-foreground">remove case</button>}
        </div>
        {cur && (
          <p className={`mb-2 font-semibold ${passed(cur) ? "text-green-400" : "text-red-400"}`}>
            {cur.error ?? (cur.status === "compile" ? "Compile Error" : cur.status === "runtime" ? "Runtime Error" : cur.status === "tle" ? "Time Limit Exceeded" : cur.expected === undefined ? "Ran (no expected output for custom input)" : passed(cur) ? "Accepted" : "Wrong Answer")}
            {cur.mock ? " (mock runner)" : ""}
          </p>
        )}
        <div className="text-muted-foreground">Input <span className="text-xs">(first line = number of test cases)</span></div>
        <textarea value={inputs[active]} readOnly={active === 0} onChange={(e) => setInputs((x) => x.map((v, i) => (i === active ? e.target.value : v)))} rows={4}
          className="mt-1 w-full rounded-md border bg-muted/40 p-2 font-mono text-sm" />
        {cur?.stdout !== undefined && <><div className="mt-2 text-muted-foreground">Output</div><pre className="whitespace-pre-wrap rounded bg-muted/60 p-2 font-mono">{cur.stdout || "(empty)"}</pre></>}
        {cur?.expected !== undefined && <><div className="mt-2 text-muted-foreground">Expected</div><pre className="whitespace-pre-wrap rounded bg-muted/60 p-2 font-mono">{cur.expected}</pre></>}
        {cur?.stderr && <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-red-300">{cur.stderr}</pre>}
      </div>
    </div>
  );
}
