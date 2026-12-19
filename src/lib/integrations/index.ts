export * from "./types";
export { getLeetCode, normalizeLeetCode } from "./leetcode";
export { getCodeforces, computeCodeforces } from "./codeforces";
export { getGitHub } from "./github-stats";
export { getHandles } from "./handles";
import type { Handles } from "./types";
import { getLeetCode } from "./leetcode";
import { getCodeforces } from "./codeforces";
import { getGitHub } from "./github-stats";

/** Fetch every connected platform in parallel; missing handle or total failure -> null. */
export async function getAllPlatforms(h: Handles) {
  const [leetcode, codeforces, github] = await Promise.all([
    h.leetcode ? getLeetCode(h.leetcode) : null, h.codeforces ? getCodeforces(h.codeforces) : null, h.github ? getGitHub(h.github) : null,
  ]);
  return { leetcode, codeforces, github };
}
