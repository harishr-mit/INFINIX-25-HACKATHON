export type Lang = "python" | "javascript" | "java" | "cpp";
export const LANGS: Lang[] = ["python", "javascript", "java", "cpp"];

export type RunResult = {
  stdout: string;
  stderr: string;
  // ok = ran to exit 0; compile = compile error; runtime = non-zero exit; tle = killed after timeout
  status: "ok" | "compile" | "runtime" | "tle";
};

export interface Runner {
  run(lang: Lang, code: string, stdin: string): Promise<RunResult>;
}
