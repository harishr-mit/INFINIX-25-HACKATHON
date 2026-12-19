// node tests/fill.mjs — writes tests/results.json into the Result column of the 00-11 md files and prints totals
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const res = JSON.parse(readFileSync("tests/results.json", "utf8")); const tot = { P: 0, F: 0, "-": 0, none: 0 }; const fails = [];
for (const f of readdirSync("tests").filter((x) => /^\d\d-.*\.md$/.test(x))) {
  const out = readFileSync(`tests/${f}`, "utf8").split("\n").map((l) => {
    const m = l.match(/^\| ([A-Z]+-\d+) \|/); if (!m) return l;
    const r = res[m[1]]; const cells = l.replace(/\s*\|\s*$/, "").split(" | ");
    const note = r?.note ? ` ${r.note.replace(/\|/g, "/").slice(0, 160)}` : "";
    const val = !r ? "- not run (time)" : r.r === "P" ? `P${note}` : r.r === "F" ? `**F**${note}` : `-${note}`;
    if (!r) tot.none++; else tot[r.r]++; if (r?.r === "F") fails.push(`${m[1]}: ${r.note}`);
    cells[cells.length - 1] = val; return cells.join(" | ") + " |";
  });
  writeFileSync(`tests/${f}`, out.join("\n"));
}
console.log(tot, "\n" + fails.join("\n"));
