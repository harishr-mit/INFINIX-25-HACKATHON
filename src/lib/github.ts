export type GhEntry = { name: string; path: string; type: "file" | "dir" | "symlink" | "submodule"; size: number };
export type GhFile = { name: string; path: string; size: number; text: string | null; html_url: string };

/** owner/repo from a github.com URL, or null. Strict charset so nothing odd reaches the API URL. */
export function parseRepo(url: string | null | undefined): { owner: string; repo: string } | null {
  const m = url?.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
  return m ? { owner: m[1], repo: m[2] } : null;
}

const enc = (path: string) => path.split("/").map(encodeURIComponent).join("/");

/** Directory listing (array) or file (object) at `path` on the default branch.
 *  Public repos work unauthenticated (60 req/h per IP; responses cached 5 min). GITHUB_TOKEN (server env) lifts the limit and allows private repos its owner can read. */
const gh = (path: string) =>
  fetch(`https://api.github.com/repos/${path}`, {
    headers: { Accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) },
    next: { revalidate: 300 },
  });
const json = async <T,>(path: string, fallback: T): Promise<T> => { const r = await gh(path); return r.ok ? ((await r.json()) as T) : fallback; };

export type RepoInfo = {
  description: string | null; homepage: string | null; topics: string[]; stars: number; watching: number; forks: number;
  release: { name: string; url: string } | null;
  contributors: { login: string; avatar: string; url: string; commits: number }[];
  languages: { name: string; pct: number }[];
};

/** Sidebar data (About / Releases / Contributors / Languages). 4 API calls, cached 5 min; null if the repo can't be read.
 *  shortcut: Packages isn't shown, GitHub's packages API needs an authenticated user. */
export async function ghRepoInfo(owner: string, repo: string): Promise<RepoInfo | null> {
  const base = `${owner}/${repo}`;
  const r = await gh(base);
  if (!r.ok) return null;
  const j = await r.json();
  const [rel, con, lang] = await Promise.all([
    json<{ name: string | null; tag_name: string; html_url: string }[]>(`${base}/releases?per_page=1`, []),
    json<{ login: string; avatar_url: string; html_url: string; contributions: number }[]>(`${base}/contributors?per_page=10`, []),
    json<Record<string, number>>(`${base}/languages`, {}),
  ]);
  const total = Object.values(lang).reduce((a, b) => a + b, 0) || 1;
  return {
    description: j.description, homepage: j.homepage || null, topics: j.topics ?? [], stars: j.stargazers_count, watching: j.subscribers_count, forks: j.forks_count,
    release: rel[0] ? { name: rel[0].name || rel[0].tag_name, url: rel[0].html_url } : null,
    contributors: (Array.isArray(con) ? con : []).map((c) => ({ login: c.login, avatar: c.avatar_url, url: c.html_url, commits: c.contributions })),
    languages: Object.entries(lang).map(([name, b]) => ({ name, pct: (b / total) * 100 })).sort((a, b) => b.pct - a.pct),
  };
}

export async function ghContents(owner: string, repo: string, path: string): Promise<{ dir: GhEntry[] } | { file: GhFile } | { error: string }> {
  const res = await gh(`${owner}/${repo}/contents/${enc(path)}`);
  if (res.status === 404) return { error: "Not found — the repo may be private or the path doesn't exist." };
  if (res.status === 403 || res.status === 429) return { error: "GitHub rate limit reached. Try again later (set GITHUB_TOKEN to raise the limit)." };
  if (!res.ok) return { error: `GitHub returned ${res.status}.` };
  const j = await res.json();
  if (Array.isArray(j)) {
    const dir = (j as GhEntry[]).map(({ name, path, type, size }) => ({ name, path, type, size }));
    return { dir: dir.sort((a, b) => Number(b.type === "dir") - Number(a.type === "dir") || a.name.localeCompare(b.name)) };
  }
  const text = j.encoding === "base64" ? Buffer.from(j.content, "base64").toString("utf8") : null; // null for files >1 MB
  return { file: { name: j.name, path: j.path, size: j.size, text: text !== null && !text.includes("\u0000") ? text : null, html_url: j.html_url } };
}
