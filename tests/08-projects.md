# 08 Projects, milestones, GitHub code browser

Code: `src/app/projects/*`, `src/lib/github.ts`. GitHub tests hit the live GitHub API (60 req/h unauthenticated; set `GITHUB_TOKEN` to lift).

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| PROJ-01 | `/projects` list | Cards with title, status badge, stack badges, milestone progress | M | |
| PROJ-02 | Empty list | Empty state + add form | M | |
| PROJ-03 | Add project (title, description, stack `"React, Node"`, GitHub URL, status) | Created; stack split to 2 badges | M | |
| PROJ-04 | Add with empty title | Not added | A | |
| PROJ-05 | Non-http GitHub URL | Stored as null | A | |
| PROJ-06 | Status other than idea/active/completed | Falls back to `active` | A | |
| PROJ-07 | Limits: title 120, description 1000, stack 15 items | Truncated | A | |
| PROJ-08 | Open project detail | Tabs Overview / Milestones / Code; `?tab=` deep links work | M | |
| PROJ-09 | Invalid tab value | Falls back to Overview | M | |
| PROJ-10 | `/projects/abc`, other user's id, deleted id | 404 | A | |
| PROJ-11 | Change status via select | Badge updates everywhere | M | |
| PROJ-12 | Edit details | Saved, reflected on list and detail | M | |
| PROJ-13 | Delete project (confirmation text, "Yes, delete") | Redirect to list, milestones gone | M | |
| PROJ-14 | Update/delete/status of another user's project (crafted id) | No change (RLS) | A | |
| MS-01 | Add milestone with/without due date | Listed, progress `0/n` | M | |
| MS-02 | Toggle milestone | Struck through, progress % updates on detail and list | M | |
| MS-03 | Overdue milestone | Amber "Overdue: Due <date>" only when not done and due < today | M | |
| MS-04 | Edit milestone title/due | Saved | M | |
| MS-05 | Delete milestone | Removed | M | |
| MS-06 | Empty title | Not added | A | |
| MS-07 | Add milestone to another user's project (crafted `project_id`) | Rejected by RLS | A | |
| CODE-01 | Code tab, project without GitHub link | Message explaining how to add one | M | |
| CODE-02 | Code tab with non-repo GitHub URL | "doesn't look like a repository URL" message | M | |
| CODE-03 | Code tab, public repo | Root listing: folders first, then files alphabetical; sidebar About/Releases/Contributors/Languages | M | |
| CODE-04 | Open folder, breadcrumb back | Navigates; `?path=` deep link works | M | |
| CODE-05 | Open text file | Content rendered with size and GitHub link | M | |
| CODE-06 | Open binary / > 1 MB file | No inline text; link to GitHub | M | |
| CODE-07 | Missing path / private repo | "Not found — the repo may be private…" | M | |
| CODE-08 | GitHub rate limit (403/429) | Rate-limit message, no crash | M | |
| CODE-09 | `parseRepo` on `https://github.com/o/r`, `.git`, trailing path, `www.`, bad hosts, injection chars | Valid forms parsed; invalid → null | A | |
