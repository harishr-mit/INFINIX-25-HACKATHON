import { NextResponse } from "next/server";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { getRunner, isMock, LANGS, type Lang } from "@/lib/runner";

const norm = (s: string) => s.replace(/\r/g, "").trim();

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { slug, language, code, mode, input } = await req.json();
  if (!LANGS.includes(language) || typeof code !== "string" || code.length > 20000 || !["run", "submit"].includes(mode))
    return NextResponse.json({ error: "bad request" }, { status: 400 });

  const { data: problem } = await sb.from("problems").select("id, sample_input, sample_output").eq("slug", slug).single();
  if (!problem) return NextResponse.json({ error: "no such problem" }, { status: 404 });

  const runner = getRunner();
  if (mode === "run") {
    const stdin = typeof input === "string" && input.trim() ? input : problem.sample_input;
    const r = await runner.run(language as Lang, code, stdin);
    return NextResponse.json({ ...r, expected: stdin.trim() === problem.sample_input.trim() ? problem.sample_output : undefined });
  }

  // Submit: hidden tests are read with the service role (no client access); all cases go in ONE run (first line = T)
  const admin = createAdmin();
  const { data: tests } = await admin.from("problem_tests").select("input, expected_output").eq("problem_id", problem.id).order("id");
  if (!tests?.length) return NextResponse.json({ error: "no tests" }, { status: 500 });
  const stdin = `${tests.length}\n${tests.map((t) => t.input.trim()).join("\n")}\n`;
  const expected = tests.map((t) => t.expected_output.trim()).join("\n");

  let status: "accepted" | "wrong" | "error" | "tle";
  let r;
  if (isMock()) {
    r = await runner.run(language as Lang, code, stdin);
    status = "accepted";
  } else {
    r = await runner.run(language as Lang, code, stdin);
    status = r.status === "tle" ? "tle" : r.status !== "ok" ? "error" : norm(r.stdout) === norm(expected) ? "accepted" : "wrong";
  }
  await admin.from("submissions").insert({ user_id: user.id, problem_id: problem.id, language, code, status });
  // never echo hidden tests/expected output; show only the first differing line number
  const a = norm(r.stdout).split("\n"), b = expected.split("\n");
  const firstDiff = status === "wrong" ? a.findIndex((l, i) => l.trim() !== (b[i] ?? "").trim()) + 1 || Math.min(a.length, b.length) + 1 : undefined;
  return NextResponse.json({ status, stderr: r.stderr.slice(0, 2000), runStatus: r.status, total: tests.length, firstDiffCase: firstDiff, mock: isMock() });
}
