"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FIELDS, guessMapping, isSolved, parseCsv, type Field, type Mapping } from "@/lib/csv";
import { importSolves, type ImportResult, type ImportRow } from "./import-actions";

const LABEL: Record<Field, string> = {
  title: "Problem title *", url: "Link", difficulty: "Difficulty", topic: "Topic / tags", date: "Solved date", platform: "Platform", status: "Status (only “Accepted/Solved” rows)",
};
const sel = "rounded-md border border-white/10 bg-white/[0.04] px-2 py-2 text-sm w-full";

export function Importer() {
  const [rows, setRows] = useState<string[][]>([]);
  const [map, setMap] = useState<Mapping>({});
  const [platform, setPlatform] = useState("LeetCode");
  const [msg, setMsg] = useState<string>("");
  const [pending, start] = useTransition();
  const headers = rows[0] ?? [];
  const body = rows.slice(1);

  async function onFile(f?: File) {
    setMsg("");
    if (!f) return;
    const parsed = parseCsv(await f.text());
    if (parsed.length < 2) { setRows([]); setMsg("That file has no data rows."); return; }
    setRows(parsed); setMap(guessMapping(parsed[0]));
  }
  const cell = (r: string[], f: Field) => (map[f] === undefined ? undefined : (r[map[f]!] ?? "").trim());
  const toRow = (r: string[]): ImportRow => ({ title: cell(r, "title") ?? "", url: cell(r, "url"), difficulty: cell(r, "difficulty"), topic: cell(r, "topic"), date: cell(r, "date"), platform: cell(r, "platform") });
  const keep = (r: string[]) => (map.status === undefined || isSolved(cell(r, "status")!)) && !!cell(r, "title");
  const ready = body.filter(keep);

  function run() {
    start(async () => {
      const res: ImportResult = await importSolves(ready.map(toRow), platform);
      setMsg(res.error ? `Failed after ${res.added} rows: ${res.error}` : `Imported ${res.added} · ${res.duplicates} already logged (skipped) · ${res.noTopic} without a matching topic`);
      if (!res.error) setRows([]);
    });
  }

  return (
    <details className="glass p-4">
      <summary className="cursor-pointer text-sm font-medium">Import from CSV (LeetCode export or any spreadsheet)</summary>
      <div className="mt-3 space-y-3">
        <input type="file" accept=".csv,text/csv" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm" />
        {headers.length > 0 && (
          <>
            <p className="text-sm text-muted-foreground">Match your columns to our fields (auto-guessed — change any that look wrong).</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <label key={f} className="space-y-1 text-xs">{LABEL[f]}
                  <select className={sel} value={map[f] ?? ""} onChange={(e) => setMap({ ...map, [f]: e.target.value === "" ? undefined : Number(e.target.value) })}>
                    <option value="">— none —</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                  </select>
                </label>
              ))}
              <label className="space-y-1 text-xs">Platform when no column is mapped
                <Input value={platform} onChange={(e) => setPlatform(e.target.value)} />
              </label>
            </div>
            <div className="overflow-x-auto rounded-md border text-xs">
              <table className="w-full"><thead><tr className="text-left text-muted-foreground">{["Title", "Link", "Difficulty", "Topic", "Date"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
                <tbody>{ready.slice(0, 5).map((r, i) => <tr key={i} className="border-t"><td className="p-2">{cell(r, "title")}</td><td className="p-2 max-w-40 truncate">{cell(r, "url")}</td><td className="p-2">{cell(r, "difficulty")}</td><td className="p-2">{cell(r, "topic")}</td><td className="p-2">{cell(r, "date")}</td></tr>)}</tbody></table>
            </div>
            {map.title === undefined
              ? <p className="text-sm text-destructive">Pick the column that holds the problem title.</p>
              : <Button onClick={run} disabled={pending || !ready.length}>{pending ? "Importing…" : `Import ${ready.length} problems`}</Button>}
          </>
        )}
        {msg && <p className="text-sm">{msg}</p>}
      </div>
    </details>
  );
}
