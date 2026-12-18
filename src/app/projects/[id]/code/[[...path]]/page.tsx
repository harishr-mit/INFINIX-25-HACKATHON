import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ghContents, ghRepoInfo, parseRepo, type RepoInfo } from "@/lib/github";

const href = (id: string, path: string) => `/projects/${id}/code${path ? "/" + path.split("/").map(encodeURIComponent).join("/") : ""}`;
// GitHub's colours for common languages; anything else gets a neutral grey
const LANG_COLOR: Record<string, string> = { TypeScript: "#3178c6", JavaScript: "#f1e05a", CSS: "#563d7c", HTML: "#e34c26", Python: "#3572A5", Java: "#b07219", "C++": "#f34b7d", C: "#555555", Go: "#00ADD8", Rust: "#dea584", Shell: "#89e051" };
const lc = (n: string) => LANG_COLOR[n] ?? "#8b949e";
const Side = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2 border-b pb-4 last:border-0"><h2 className="font-semibold">{title}</h2>{children}</section>
);
function Sidebar({ i }: { i: RepoInfo }) {
  return (
    <aside className="space-y-4 text-sm">
      <Side title="About">
        <p className={i.description ? "" : "italic text-muted-foreground"}>{i.description ?? "No description, website, or topics provided."}</p>
        {i.homepage && /^https?:\/\//i.test(i.homepage) && <a href={i.homepage} target="_blank" rel="noreferrer" className="block truncate underline">{i.homepage}</a>}
        {i.topics.length > 0 && <div className="flex flex-wrap gap-1">{i.topics.map((t) => <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-xs">{t}</span>)}</div>}
        <ul className="space-y-1 text-muted-foreground">
          <li>⭐ <b className="text-foreground">{i.stars}</b> stars</li><li>👁 <b className="text-foreground">{i.watching}</b> watching</li><li>🍴 <b className="text-foreground">{i.forks}</b> forks</li>
        </ul>
      </Side>
      <Side title="Releases">
        {i.release ? <a href={i.release.url} target="_blank" rel="noreferrer" className="underline">{i.release.name}</a> : <p className="text-xs text-muted-foreground">No releases published</p>}
      </Side>
      <Side title={`Contributors ${i.contributors.length}`}>
        <ul className="space-y-2">
          {i.contributors.map((c) => (
            <li key={c.login}>
              <a href={c.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
                {/* eslint-disable-next-line @next/next/no-img-element -- remote avatar, not worth an image-domain config */}
                <img src={c.avatar} alt="" width={28} height={28} className="rounded-full" /><b>{c.login}</b>
                <span className="text-xs text-muted-foreground">{c.commits} commits</span>
              </a>
            </li>
          ))}
          {!i.contributors.length && <li className="text-xs text-muted-foreground">None listed</li>}
        </ul>
      </Side>
      <Side title="Languages">
        <div className="flex h-2 overflow-hidden rounded-full">{i.languages.map((l) => <span key={l.name} style={{ width: `${l.pct}%`, background: lc(l.name) }} title={l.name} />)}</div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {i.languages.map((l) => <li key={l.name} className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: lc(l.name) }} /><b>{l.name}</b><span className="text-muted-foreground">{l.pct.toFixed(1)}%</span></li>)}
          {!i.languages.length && <li className="text-muted-foreground">No code detected</li>}
        </ul>
      </Side>
    </aside>
  );
}
const kb = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

export default async function Code({ params }: { params: Promise<{ id: string; path?: string[] }> }) {
  const { id, path: segs = [] } = await params;
  const path = segs.map(decodeURIComponent).join("/");
  const sb = await createClient();
  const { data: project } = await sb.from("projects").select("id, title, github_url").eq("id", id).maybeSingle();
  const gh = parseRepo(project?.github_url);
  if (!project || !gh) notFound();
  // sidebar only at the repo root, like GitHub (also saves API calls)
  const [r, info] = await Promise.all([ghContents(gh.owner, gh.repo, path), path ? null : ghRepoInfo(gh.owner, gh.repo)]);
  const crumbs = path ? path.split("/") : [];

  return (
    <div className={`space-y-4 ${info ? "max-w-5xl" : "max-w-4xl"}`}>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <Link href="/projects" className="text-muted-foreground hover:underline">Projects</Link><span className="text-muted-foreground">/</span>
        <Link href={href(id, "")} className="font-semibold hover:underline">{gh.owner}/{gh.repo}</Link>
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-1"><span className="text-muted-foreground">/</span>
            <Link href={href(id, crumbs.slice(0, i + 1).join("/"))} className="hover:underline">{c}</Link></span>
        ))}
        <a href={`https://github.com/${gh.owner}/${gh.repo}`} target="_blank" rel="noreferrer" className="ml-auto text-xs text-muted-foreground underline">Open on GitHub</a>
      </div>

      <div className={info ? "grid gap-6 lg:grid-cols-[1fr_16rem]" : ""}>
        <div className="min-w-0 space-y-4">
      {"error" in r && (
        <div className="space-y-3 rounded-lg border p-5 text-sm">
          <p className="font-medium">We couldn&apos;t load this repository.</p>
          <p className="text-muted-foreground">{r.error} Check that the GitHub link on the project is correct and the repository is public.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/projects/${id}?tab=overview`} className="rounded-md border px-3 py-2 hover:bg-muted">Fix the GitHub link</Link>
            <a href={`https://github.com/${gh.owner}/${gh.repo}`} target="_blank" rel="noreferrer" className="rounded-md border px-3 py-2 hover:bg-muted">Open on GitHub ↗</a>
            <Link href={`/projects/${id}`} className="rounded-md border px-3 py-2 hover:bg-muted">← Back to project</Link>
          </div>
        </div>
      )}

      {"dir" in r && (
        <ul className="divide-y rounded-lg border text-sm">
          {crumbs.length > 0 && <li><Link href={href(id, crumbs.slice(0, -1).join("/"))} className="block p-3 hover:bg-muted/50">..</Link></li>}
          {r.dir.map((e) => (
            <li key={e.path}>
              <Link href={href(id, e.path)} className="flex items-center justify-between p-3 hover:bg-muted/50">
                <span>{e.type === "dir" ? "📁" : "📄"} {e.name}</span>
                {e.type === "file" && <span className="text-xs text-muted-foreground">{kb(e.size)}</span>}
              </Link>
            </li>
          ))}
          {!r.dir.length && <li className="p-3 text-muted-foreground">Empty folder.</li>}
        </ul>
      )}

      {"file" in r && (
        <div className="overflow-hidden rounded-lg border">
          <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2 text-sm">
            <span className="font-medium">{r.file.name} <span className="ml-2 text-xs font-normal text-muted-foreground">{kb(r.file.size)}</span></span>
            <a href={r.file.html_url} target="_blank" rel="noreferrer" className="text-xs underline">View on GitHub</a>
          </div>
          {r.file.text === null
            ? <p className="p-4 text-sm text-muted-foreground">Binary or too large (&gt; 1 MB) to preview — open it on GitHub.</p>
            : (
              <div className="overflow-x-auto font-mono text-xs leading-5">
                {r.file.text.replace(/\n$/, "").split("\n").map((line, i) => (
                  <div key={i} className="flex"><span className="w-12 shrink-0 select-none pr-3 text-right text-muted-foreground">{i + 1}</span><pre className="whitespace-pre">{line || " "}</pre></div>
                ))}
              </div>
            )}
        </div>
      )}
        </div>
        {info && <Sidebar i={info} />}
      </div>
    </div>
  );
}
