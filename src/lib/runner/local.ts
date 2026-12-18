import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Lang, RunResult, Runner } from "./types";

const RUN_MS = 5000;
const COMPILE_MS = 30000;
const CAP = 64 * 1024;

// shortcut: no sandbox, runs untrusted code on the host; demo laptop only, move to Judge0/Docker before any public use
function exec(cmd: string, args: string[], cwd: string, stdin: string, ms: number) {
  return new Promise<{ stdout: string; stderr: string; code: number | null; timedOut: boolean }>((resolve) => {
    const p = spawn(cmd, args, { cwd, windowsHide: true });
    let stdout = "", stderr = "", timedOut = false;
    const timer = setTimeout(() => { timedOut = true; p.kill("SIGKILL"); }, ms);
    p.stdout.on("data", (d) => { if (stdout.length < CAP) stdout += d; });
    p.stderr.on("data", (d) => { if (stderr.length < CAP) stderr += d; });
    p.on("error", (e) => { clearTimeout(timer); resolve({ stdout, stderr: String(e), code: -1, timedOut }); });
    p.on("close", (code) => { clearTimeout(timer); resolve({ stdout: stdout.slice(0, CAP).replace(/\r/g, ""), stderr: stderr.slice(0, CAP), code, timedOut }) /* Windows text-mode stdout emits \r\n */; });
    p.stdin.on("error", () => {});
    p.stdin.end(stdin);
  });
}

const bin = (k: string, d: string) => process.env[k] || d;

export const localRunner: Runner = {
  async run(lang: Lang, code: string, stdin: string): Promise<RunResult> {
    const dir = await mkdtemp(path.join(tmpdir(), "run-"));
    try {
      let compile: [string, string[]] | null = null;
      let run: [string, string[]];
      if (lang === "python") { await writeFile(path.join(dir, "main.py"), code); run = [bin("PYTHON_BIN", "python"), ["main.py"]]; }
      else if (lang === "javascript") { await writeFile(path.join(dir, "main.js"), code); run = [bin("NODE_BIN", "node"), ["main.js"]]; }
      else if (lang === "java") {
        await writeFile(path.join(dir, "Main.java"), code);
        const home = process.env.JAVA_HOME;
        compile = [home ? path.join(home, "bin", "javac") : "javac", ["Main.java"]];
        run = [home ? path.join(home, "bin", "java") : "java", ["-Xmx256m", "-cp", ".", "Main"]];
      } else {
        await writeFile(path.join(dir, "main.cpp"), code);
        compile = [bin("GPP_BIN", "g++"), ["-O2", "-std=c++17", "main.cpp", "-o", "main.exe"]];
        run = [path.join(dir, "main.exe"), []];
      }
      if (compile) {
        const c = await exec(compile[0], compile[1], dir, "", COMPILE_MS);
        if (c.code !== 0) return { stdout: "", stderr: c.stderr || c.stdout, status: "compile" };
      }
      const r = await exec(run[0], run[1], dir, stdin, RUN_MS);
      if (r.timedOut) return { stdout: r.stdout, stderr: r.stderr, status: "tle" };
      return { stdout: r.stdout, stderr: r.stderr, status: r.code === 0 ? "ok" : "runtime" };
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  },
};
