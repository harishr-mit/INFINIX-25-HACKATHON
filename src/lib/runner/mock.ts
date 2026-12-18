import type { Runner } from "./types";

// Used on Vercel (no runtimes there). The API route treats a mock Submit as accepted.
export const mockRunner: Runner = {
  async run() {
    return { stdout: "(mock runner: nothing was executed)", stderr: "", status: "ok" };
  },
};
