// node --env-file=.env.local scripts/test-runner.ts  — runs known-good solutions in all 4 languages against the generated tests
import { readFileSync } from "node:fs";
import { localRunner } from "../src/lib/runner/local.ts";

const content = JSON.parse(readFileSync("content/problems.json", "utf8"));
const sols: Record<string, Record<string, [string, string]>> = {
  "array-sum": {
    python: ["    pass", "    return sum(a)"],
    javascript: ["  // write your logic here and return the answer", "  return a.reduce((x, y) => x + y, 0);"],
    java: ["        return 0;", "        long s = 0; for (long x : a) s += x; return s;"],
    cpp: ["    return 0;", "    return accumulate(a.begin(), a.end(), 0LL);"],
  },
  "rotate-array": {
    python: ["    pass", "    k = b % len(a)\n    return a[-k:] + a[:-k] if k else a"],
    javascript: ["  // write your logic here and return the answer", "  const k = b % a.length; return k ? a.slice(-k).concat(a.slice(0, -k)) : a;"],
    java: ["        return null;", "        long[] r = new long[a.length]; for (int i = 0; i < a.length; i++) r[(int) ((i + b) % a.length)] = a[i]; return r;"],
    cpp: ["    return {};", "    vector<long long> r(a.size()); for (size_t i = 0; i < a.size(); i++) r[(i + b) % a.size()] = a[i]; return r;"],
  },
  "balanced-brackets": {
    python: ["    pass", "    st = []\n    m = {')': '(', ']': '[', '}': '{'}\n    for c in a:\n        if c in '([{': st.append(c)\n        elif not st or st.pop() != m[c]: return False\n    return not st"],
    javascript: ["  // write your logic here and return the answer", "  const st = [], m = { ')': '(', ']': '[', '}': '{' };\n  for (const c of a) { if ('([{'.includes(c)) st.push(c); else if (st.pop() !== m[c]) return false; }\n  return st.length === 0;"],
    java: ["        return false;", "        Deque<Character> st = new ArrayDeque<>();\n        for (char c : a.toCharArray()) { if (c == '(' || c == '[' || c == '{') st.push(c); else { if (st.isEmpty()) return false; char o = st.pop(); if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false; } }\n        return st.isEmpty();"],
    cpp: ["    return false;", "    string st; for (char c : a) { if (c == '(' || c == '[' || c == '{') st += c; else { if (st.empty()) return false; char o = st.back(); st.pop_back(); if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false; } }\n    return st.empty();"],
  },
};

let bad = 0;
for (const [slug, byLang] of Object.entries(sols)) {
  const p = content.problems.find((x: { slug: string }) => x.slug === slug);
  const stdin = `${p.tests.length}\n${p.tests.map((t: { input: string }) => t.input).join("\n")}\n`;
  const want = p.tests.map((t: { expected_output: string }) => t.expected_output).join("\n");
  for (const [lang, [find, repl]] of Object.entries(byLang)) {
    const code = p.starter_code[lang].replace(find, repl);
    if (code === p.starter_code[lang]) { console.log(slug, lang, "STUB NOT FOUND"); bad++; continue; }
    const t0 = Date.now();
    const r = await localRunner.run(lang as never, code, stdin);
    const ok = r.status === "ok" && r.stdout.trim() === want.trim();
    if (!ok) bad++;
    console.log(slug.padEnd(18), lang.padEnd(11), ok ? "PASS" : `FAIL (${r.status}) ${r.stderr.slice(0, 300)}`, `${Date.now() - t0}ms`);
  }
}
// negative checks: wrong answer, TLE, compile error
const loop = await localRunner.run("python", "while True: pass", "1\n");
const cerr = await localRunner.run("cpp", "int main( {", "1\n");
console.log("tle:", loop.status, "| compile error:", cerr.status);
if (loop.status !== "tle" || cerr.status !== "compile") bad++;
if (bad) process.exit(1);

// ---- every starter template (24 problems x 4 languages) must compile/parse with its sample input: stubs may be wrong, never broken
if (process.argv.includes("--templates")) {
  const jobs = content.problems.flatMap((p: { slug: string; sample_input: string; starter_code: Record<string, string> }) => Object.entries(p.starter_code).map(([lang, code]) => ({ slug: p.slug, lang, code, input: p.sample_input })));
  let broken = 0, i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < jobs.length) {
      const j = jobs[i++];
      const r = await localRunner.run(j.lang as never, j.code, j.input);
      const syntax = r.status === "compile" || /SyntaxError/.test(r.stderr);
      if (syntax) { broken++; console.log("BROKEN TEMPLATE", j.slug, j.lang, r.stderr.slice(0, 200)); }
    }
  }));
  console.log(`templates: ${jobs.length} checked, ${broken} broken`);
  if (broken) process.exit(1);
}
