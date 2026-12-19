import { NextResponse, type NextRequest } from "next/server";
import { getLeetCode, getCodeforces, getGitHub } from "@/lib/integrations";
import { HANDLE_RE } from "@/lib/integrations/handles";

export type HandlePreview = { platform: string; handle: string; name: string | null; avatar: string | null; headline: string };

// Auth-gated by proxy.ts. Validates the charset server-side (trust boundary) before any outbound fetch.
export async function GET(req: NextRequest) {
  const platform = req.nextUrl.searchParams.get("platform") ?? "";
  const handle = (req.nextUrl.searchParams.get("handle") ?? "").trim();
  if (!HANDLE_RE.test(handle) || !["leetcode", "codeforces", "github"].includes(platform)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  let p: HandlePreview | null = null;
  if (platform === "leetcode") {
    const d = (await getLeetCode(handle))?.data;
    if (d) p = { platform, handle: d.handle, name: d.realName, avatar: d.avatar, headline: `${d.solved.all} solved${d.contest?.rating ? ` · contest ${Math.round(d.contest.rating)}` : ""}` };
  } else if (platform === "codeforces") {
    const d = (await getCodeforces(handle))?.data;
    if (d) p = { platform, handle: d.handle, name: d.rank, avatar: d.avatar, headline: `${d.solved} solved${d.rating ? ` · rating ${d.rating}` : ""}` };
  } else {
    const d = (await getGitHub(handle))?.data;
    if (d) p = { platform, handle: d.handle, name: d.name, avatar: d.avatar, headline: `${d.publicRepos} repos · ${d.stars} stars` };
  }
  return p ? NextResponse.json(p) : NextResponse.json({ error: "not found" }, { status: 404 });
}
