# UI/UX review: every page, every element

Reviewed 2026-12-18 in two passes: (1) the full source of all 17 routes and all shared components, (2) screenshots of every page in the running app (dev server, 1536x720 desktop, demo student `aarav` and demo admin). Screenshot findings are in §3.4 (IDs V1-V19); the images are in [docs/screenshots/](screenshots/). Items tagged **(verify)** were not confirmed in the screenshots. **Mobile width could not be tested** (Chrome would not shrink below 1552 px), so mobile findings come from the code only.

Severity: **H** = blocks or confuses a user, fix before demo · **M** = noticeably rough · **L** = polish.
Roles: **S** student · **I** approved interviewer (a student) · **A** admin.
Each finding has an ID (G1, P3 …) that the to-do list in §4 refers to.

---

## 1. Global (affects every page)

### 1.1 Shell and navigation
- **G1 [H] Sidebar mixes study pages and account links.** 10 items (11 for admin): Dashboard, DSA, Problem log, Aptitude, Mock interviews, Projects, Goals & planner, Notifications, Profile, Settings, (Admin). Notifications/Profile/Settings are account tools and bury the study flow. → Study items only in the sidebar; bell + avatar menu (Profile, Settings, Admin, Sign out) in a top bar.
- **G2 [H] No active-page highlight.** All links look the same; users can't tell where they are. → `usePathname` match → highlighted background + `aria-current="page"`.
- **G3 [H] No mobile layout.** Sidebar is a fixed `w-56` column, `main` has `p-6`; on a 375 px phone the content gets ~150 px. Tables (admin, importer) and the two-column problem page overflow. → hamburger slide-over under `md`.
- **G4 [M] Sidebar is not sticky.** It stretches to page height, so on long pages (Goals, Admin, Projects) "Sign out" and the lower links scroll away. → `sticky top-0 h-screen overflow-y-auto`.
- **G5 [M] Sign out is a bare text button** at the bottom of the sidebar, styled as muted text, no icon, no confirmation of what happens. → avatar menu item.
- **G6 [M] Unread badge only refreshes every 30 s** (`router.refresh()` polling whole layout, runs 3 Supabase queries each time). Fine for a demo; a stale badge looks like a bug. → refresh on window focus too, or Supabase realtime later.
- **G7 [L] Brand "PlacePrep" is plain text**, not a link to the dashboard, no logo.
- **G8 [M] Home `/` just redirects** (5-line page) and everyone lands on `/profile` after login (see L2). Returning users should land on the dashboard.

### 1.2 Typography and theme
- **G9 [H] Serif font everywhere** because `--font-sans` pointed at itself. **Fixed** in `globals.css` (now `var(--font-geist-sans)`). **Verified in the screenshots (§3.4): every page now renders in Geist.**
- **G10 [L] Dark theme is hard-coded** (`<html class="dark">`); the light `:root` tokens are dead code, and `color-scheme` isn't set, so native controls (date picker, scrollbars, select dropdown) may render light on dark. **(verify)**
- **G11 [L] Heading scale is ad-hoc**: every page uses `text-2xl font-semibold`, sections use `text-lg font-medium` or `font-medium` or `text-sm uppercase`. Three section-heading styles on different pages.

### 1.3 Layout consistency
- **G12 [M] Content widths differ per page**: `max-w-xl` (Profile, Settings), `2xl` (Notifications, Roadmap, Quiz, Interview detail), `3xl` (most), `4xl/5xl` (Dashboard, Admin, code browser), full-width (Problem). Content jumps left/right as you navigate. → one `PageShell` with a few named widths.
- **G13 [M] No page titles in the browser tab.** Every tab says "PlacePrep" (only Settings sets metadata). Bad for multi-tab use and history. → `metadata.title` per page ("Dashboard · PlacePrep").
- **G14 [M] No breadcrumbs / consistent back links.** Some pages have "← Topic", "← Aptitude", "← Mock interviews", the code browser has a breadcrumb, others nothing.

### 1.4 Forms and feedback
- **G15 [H] Placeholders are used instead of labels** on Login, Log, Projects, Goals, Interviews, Importer. Once typing starts the field's meaning disappears; screen readers get nothing. Two date inputs sit next to a title input with no hint what the date is ("due"? "solved"?). → visible `<label>` on every field (Profile already does this right: copy that pattern).
- **G16 [H] No feedback after any server action.** Saving, adding, deleting, toggling: the page silently revalidates. No "Saved", no error text if the insert fails, no disabled state while pending. → toast + `useFormStatus` pending state.
- **G17 [H] Deletes are instant, no confirm, no undo**: project ✕, milestone ✕, goal ✕, task ✕, to-do ✕, plus "Cancel request" on interviews. One mis-click on a 12 px `✕` loses data (and neighbours are 4 px apart). → confirm popover, bigger hit area.
- **G18 [M] Inline "Edit" is a tiny underlined `text-xs` `<details>` summary.** Easy to miss and to mis-tap; edit forms open in the middle of lists, pushing content down. → pencil icon button on the right; edit in a dialog or inline row.
- **G19 [M] Touch targets are small.** Buttons are 32 px (`default`) and 28 px (`sm`); inputs 32 px; ✕ buttons ~12 px. Mobile guidance is 44 px. → bump to `h-10` on mobile.
- **G20 [M] Native `<select>` styled by hand in every file** (`const sel = "rounded-md border bg-background px-2 py-2 text-sm"` is copy-pasted in 6 files) and its height (36 px) differs from `Input` (32 px) so rows misalign. → shared `Select` using the same height as `Input`.
- **G21 [M] Status/colour is often the only signal**: roadmap dots (green vs grey), difficulty text colours, quiz ✓/✗ (these have glyphs, good), streak strip squares, progress bars. → add text/icon alongside colour; `title`s exist on the streak strip only.
- **G22 [L] Mixed button idioms**: some actions are `Button`, some are raw `<button>` with `text-xs` (✕, checkbox-style toggles). Checkbox-style toggles are `<button>` with a drawn box: not announced as checkboxes. → `role="checkbox" aria-checked`.

### 1.5 States
- **G23 [H] No `loading.tsx` anywhere.** Dashboard and Admin run heavy queries (admin reads every student's data with the service role; dashboard loads the whole cohort) and the code browser calls the GitHub API on each click. The screen freezes on the old page with no spinner. → `loading.tsx` skeletons for dashboard, admin, projects/[id]/code.
- **G24 [H] No `error.tsx` / `not-found.tsx`.** A Supabase or GitHub failure shows Next's default error page; a bad URL shows Next's default 404 with no way back. → friendly pages with "Back to dashboard".
- **G25 [M] Empty states are plain muted sentences** ("Nothing yet.", "No requests yet."). A new student's first dashboard is mostly empty charts. → each empty state names the first step with a button.

### 1.6 Accessibility
- **G26 [M]** No visible skip link; focus ring depends on the shadcn defaults and is missing on the raw `<a>`/`<Link>` cards (DSA topic cards, roadmap rows, quiz cards). **(verify)**
- **G27 [M]** `text-muted-foreground` is used for a lot of important text (dates, counts, hints) at `text-xs`; contrast on the dark background should be measured. **(verify)**
- **G28 [L]** Emoji used as icons (📁 📄 ⭐ 👁 🍴 ✓ ✕ ●/○): inconsistent with the lucide icons in the sidebar, rendered differently per OS, and read aloud by screen readers.
- **G29 [L]** Charts have a "View data" table (good), but the Peer comparison card shows its table twice (once in "View data", once visible).

---

## 2. Page by page

### 2.1 Login `/login` (all)
- **L1 [M]** Left pitch column is useful, but the right form has two headings of the same weight ("Your placement prep…" and "Sign in") competing. On mobile the pitch pushes the form below the fold. → form first on mobile.
- **L2 [H]** Everyone is sent to `/profile` after sign-in (`router.push("/profile")`); a returning student expects the dashboard. → new sign-up → Profile; sign-in → Dashboard.
- **L3 [M]** No "Forgot password?"; no show/hide password toggle; "(min 6)" is in the placeholder only.
- **L4 [M]** Sign-up: if Supabase email confirmation is on, `router.push` happens before the user is confirmed and they bounce back to login with no explanation. **(verify)** → "Check your email" state.
- **L5 [L]** Errors are red text with no `role="alert"`; the Google button has no loading state and no Google logo; no "Continue as demo user" for judges.
- **L6 [L]** The mode switch ("No account? Sign up") is a muted underlined text button; users miss it. → segmented Sign in / Sign up tabs.

### 2.2 Dashboard `/dashboard` (S)
- **D1 [M]** Header is "Dashboard {full name}" with the name in muted small text; no greeting or date, no "what should I do now". → "Good afternoon, Aarav" + one primary call-to-action from the weakest topic.
- **D2 [M]** The "Show:" toggle pills (●/○) are a power-user setting placed at the top of the page, above the content. They look like filter tabs but behave like checkboxes, and the choice lives only in localStorage (lost on another device). → tuck into a "Customize" menu, or switch to real tabs.
- **D3 [M]** All 4 groups open at once = ~12 cards and 6 charts on one scroll. → Overview first; Coding / Interview & aptitude / Peers as tabs.
- **D4 [M]** Readiness card: big "72/100" with no trend, no colour band (red/amber/green) and no explanation until the tiny footnote. Footnote is the only place the formula is described.
- **D5 [M]** "Focus next" rows link to the topic but say nothing about the action ("Solve 3 more Arrays problems"); the muted `reason` line is tiny. → make the reason the headline and add a "Practice" button.
- **D6 [L]** Practice streak tile and Today's plan card are split across columns with unrelated heights; "open planner" is a tiny underlined link.
- **D7 [M]** Interview/aptitude tile row builds three tiles but `.slice(0, 2)` drops the third aptitude area, so one of Quant/Logical/Verbal never appears in tiles (it is only in the table below). Likely unintended. **(verify)**
- **D8 [M]** Charts: 14-day submissions chart skips every second day label (`interval={1}`); topic bars have a fixed 130 px label column (long topic names truncate, and it eats half the width on mobile); radar labels at 11 px.
- **D9 [L]** Empty chart messages are centred grey text inside a tall card; fine, but "No quizzes yet." has no link to the quiz list.
- **D10 [M]** Peer comparison: the card duplicates its numbers (bar chart, "View data", visible table). Percentile wording ("share of the cohort you are ahead of") is below the title in small print. Raw cohort average next to "you" is good; drop the duplicate table.
- **D11 [L]** No date range control (last 14 days is fixed), no export.

### 2.3 DSA topics `/dsa` (S)
- **S1 [M]** Header line "x/y built-in problems solved · n logged from other platforms" is good data but plain text. → overall progress bar + "Continue where you left off" button.
- **S2 [M]** 14-ish topic cards are a vertical list of equally sized rows with only a bar; no difficulty mix, no "next problem", no search/filter, no sort by weakest.
- **S3 [L]** "(+2 logged)" next to the count is cryptic. → tooltip "2 solved on other platforms".
- **S4 [L]** Whole card is a link (good), but the hover effect is the only affordance; add a chevron.

### 2.4 Topic roadmap `/dsa/[topic]` (S)
- **R1 [M]** The timeline dots use `absolute -left-[31px]` tuned to a specific padding: fragile (breaks if padding changes) and the solved/unsolved difference is colour only (G21).
- **R2 [M]** No summary ("4/9 solved"), no "next unsolved" highlight or jump button.
- **R3 [L]** Difficulty badge uses text colour only; the solved state isn't repeated as text/icon on the row itself.
- **R4 [L]** The back link "← DSA" is `text-sm muted`; ok, but the same pattern should be everywhere (G14).

### 2.5 Problem page `/problems/[slug]` (S) , the most important screen
- **PR1 [H]** Two-column layout (`lg:grid-cols-2`) but the page itself scrolls: statement left can be long, editor right is 420 px tall and the **result panel appears below the editor**, so after pressing Submit the verdict is off-screen on a laptop. → fixed-height split pane, statement scrolls independently, result docked under the editor.
- **PR2 [M]** Under 1024 px it stacks: statement, then editor far below. → tabs "Problem | Code" on small screens.
- **PR3 [M]** Header shows difficulty as muted small text; no solved ✓, no topic chip beyond the "← Topic" link, no Prev/Next problem navigation.
- **PR4 [M]** Editor toolbar: language `<select>`, Run, Submit. Missing: reset-to-starter, font size, keyboard shortcut (Ctrl+Enter to run), "Run" vs "Submit" explanation. Language change keeps per-language code (good) but isn't persisted across reloads (draft lost).
- **PR5 [M]** Monaco loads async with the library's default "Loading…" text; fixed `height="420px"`, `vs-dark` regardless of site theme.
- **PR6 [M]** "Custom input for Run" is a collapsed `<details>` in muted text; first-time users won't find it. The sample input/output boxes are static and not linked to it.
- **PR7 [M]** Result panel: verdict colours good; shows "Expected on sample" only after Run; no runtime/memory, no per-test list on Submit (only "first difference at test n of N"), no submission history for this problem. The "(mock runner)" suffix leaks implementation detail to students.
- **PR8 [L]** Statement renderer is a hand-rolled bold/italic/code splitter; no lists, no headings, no constraint formatting. Fine for seed data; limits authors.
- **PR9 [L]** Busy state changes button text ("Running…", "Judging…") but no spinner and both buttons disable (good).

### 2.6 Problem log `/log` (S)
- **LG1 [H]** Separate page for what is conceptually "my solves in DSA"; the sidebar then has DSA and Problem log side by side. → merge into DSA as tabs `Roadmap | My solves | Import` (user suggestion).
- **LG2 [H]** **No way to delete a logged solve** (edit exists, delete does not): a wrong import can't be undone one by one.
- **LG3 [M]** Order is Import (collapsed) → add form (always open, 6 fields) → list. The list is what people come for and it is pushed down. → toolbar with `Add` and `Import` buttons, list first.
- **LG4 [M]** List is capped at 50 with no pagination, search, or filter by platform/topic/difficulty, and no total count, so after a 300-row LeetCode import most rows are invisible.
- **LG5 [M]** No analytics for logged data (user note: "analytics of imported data"): counts feed the dashboard total only. → per-platform, per-difficulty, per-topic breakdown and a calendar heat-map on the My solves tab.
- **LG6 [L]** Row meta joins platform · topic · difficulty in one muted string; difficulty has no colour although the roadmap colours it.
- **LG7 [L]** Dates shown with `toLocaleDateString()` (server locale vs browser locale mismatch risk, **verify** for hydration/format).

### 2.7 CSV importer (inside Log)
- **IM1 [M]** Collapsed `<details>` titled "Import from CSV (LeetCode export or any spreadsheet)": long, and the feature is a headline capability.
- **IM2 [M]** Bare native file input, no drop zone, no sample file/link to "how to export from LeetCode".
- **IM3 [M]** Mapping UI: 7 dropdowns + platform text in a 2-column grid, then a 5-row preview of only mapped columns. Good idea; but the preview shows only rows that pass the status filter, with no count of skipped rows or reason.
- **IM4 [L]** Result message is a single sentence appended below the button (`Imported 12 · 3 already logged …`); easy to miss, and nothing links to the imported list or analytics.
- **IM5 [L]** Import button label "Import N problems" is clear (good); error text uses `text-destructive` while the rest of the app uses `text-red-400`.

### 2.8 Aptitude list `/aptitude` (S)
- **A1 [M]** Mock test then three stacked sections (Quant / Logical / Verbal) of cards. Fine, but no "recommended next" and no overall accuracy summary at the top.
- **A2 [L]** Card line "N attempts · best x% · last y% · avg zs" is dense; the best/last could be two numbers with a small trend arrow.
- **A3 [L]** Section titles are `text-sm uppercase` muted: low contrast for primary grouping.

### 2.9 Quiz `/aptitude/[quiz]` (S)
- **Q1 [M]** Start screen is good (explains the timer). After Start the sticky header shows title + timer; **no question progress**, no question navigator, no "flag for review".
- **Q2 [H]** "Submit (n/m answered)" submits immediately even with unanswered questions; no "You left 3 blank, submit?" confirm. Leaving the page mid-quiz silently loses the attempt (no `beforeunload` warning).
- **Q3 [M]** Timer turns red only below 60 s, no warning at e.g. 5 min; no audible/visual alert at the end besides auto-submit.
- **Q4 [M]** Result: green/red per option and ✓/✗ glyphs (good), but **no explanations** for wrong answers, which is what makes a quiz a learning tool; no "review wrong only" filter; "Try again" is `location.reload()` (full page reload).
- **Q5 [L]** Radio rows have large hit areas (good); no keyboard shortcut (1–4) to pick an option.

### 2.10 Mock interviews `/interviews` (S, I)
- **I1 [H]** One page holds the request form, My requests, Open board, Interviews I take, and Become an interviewer. Students never need the board; interviewers need the board first. The **request form dominates the top** even for interviewers. → role-aware tabs: Students `My interviews | Request`; Interviewers also `Board | I'm taking`.
- **I2 [M]** "Request an interview": type select + free-text topics + free-text preferred slots. Slots as free text can't be sorted/compared by the interviewer; topics as comma text invites typos. → topic chips from the topics table, date/time-range picker.
- **I3 [M]** Request rows show status as an outline badge only; no colour per status (open / scheduled / completed / cancelled), no date emphasis.
- **I4 [M]** "Become an interviewer" lives at the bottom of this page; discoverability is low and it belongs in Profile/avatar menu. After "Apply", the page shows only a muted "pending" sentence.
- **I5 [L]** Names are looked up with the service role (design choice); a missing name renders "—".

### 2.11 Interview detail `/interviews/[id]` (S, I, A)
- **ID1 [M]** Status is only a badge. → stepper Requested → Scheduled → Completed, with the next action highlighted.
- **ID2 [M]** Accept & schedule form: datetime-local + Meet link, both required (good); no timezone shown, no "add to calendar" file.
- **ID3 [H]** Score form: five rubric `<select>`s all default to **3**, so an interviewer can click Submit without thinking and record all 3s. → no default, or a 1–5 button row; require all.
- **ID4 [M]** Question checklist is a long raw checkbox list of template questions; "Your own questions, one per line" and notes are plain textareas with no character guidance.
- **ID5 [M]** Result card: shows rubric numbers and notes but no visual (the dashboard has a radar; this page could too).
- **ID6 [M]** Student "Rate your interviewer" is a `<select>` 1–5 → star control; "Cancel request" is an outline button with no confirm (G17).
- **ID7 [L]** Meeting link displays as a raw URL; use a "Join meeting" button. Candidate details block hides for the student by design (good).

### 2.12 Projects `/projects` (S)
(see the user's requested redesign in §3)
- **PJ1 [H]** The page is **Skills panel + one full card per project + Add form**, every card open with status select + Set button, edit box, progress bar, milestones with their own edit/delete, and an add-milestone form. Does not scan like a repo list; with 5 projects it is ~5 screens.
- **PJ2 [H]** "GitHub" and "Browse code" are tiny underlined links beside the title; "Browse code" appears only if the URL parses, with no hint why it's missing otherwise.
- **PJ3 [M]** Status uses a `<select>` + a separate **Set** button (two steps, easy to forget). → status badge dropdown that saves on change.
- **PJ4 [M]** Milestone checkbox is a form button; milestone row has the title, a due date in parentheses, ✕, and an Edit summary in a line of its own. Overdue milestones aren't flagged.
- **PJ5 [M]** Add-project form is at the very bottom of a long list (below the fold). It uses placeholders as labels (G15) and tech stack as comma text. → "New project" button + dialog; tech stack as chips.
- **PJ6 [M]** The Skills block (derived from accepted solutions + stacks) sits above the projects: it is about the student overall, not projects. The level thresholds (Beginner/Intermediate/Advanced) are not explained. → move to Profile; add a tooltip with the rule.
- **PJ7 [L]** Colour-coded skill levels (green/yellow/grey text) have the level word inside the badge (good), but badges are `outline` with low contrast.

### 2.13 Code browser `/projects/[id]/code/…` (S)
- **CB1 [M]** Entry point is the tiny link (PJ2). User request: show it **on the project detail page**.
- **CB2 [M]** File list uses 📁/📄 emoji, no sort indicator, no last-commit info. No syntax highlighting (plain `<pre>` lines), **no README rendering** (the first thing people look at on GitHub), no branch name/selector, no file download/raw link.
- **CB3 [M]** Server fetch from the GitHub API on every click, no loading UI (G23); the unauthenticated GitHub rate limit (60/h) is shown as a muted sentence, no retry/"open on GitHub" button next to it.
- **CB4 [L]** Sidebar (About/Releases/Contributors/Languages) only at repo root (intentional, GitHub-like). The 28 px avatars have empty alt (good, decorative) but the `<img>` bypasses next/image (documented).
- **CB5 [L]** Breadcrumb "Projects / owner/repo / path" is good; the "Open on GitHub" link right-aligned is easy to miss.

### 2.14 Goals & planner `/goals` (S)
- **GO1 [H]** Four concepts on one long page with overlapping meaning: **Streak**, **Today's plan** (tasks), **Goals** (measurable targets) and **To-dos** (free-text goals). "Goals" vs "To-dos" vs "Today's plan" confuse users. → tabs `Today | Goals | To-dos`, rename "To-dos" to "Checklist" or merge into Goals with a type toggle.
- **GO2 [M]** The streak card duplicates the dashboard tile; keep a compact version.
- **GO3 [M]** "Generate from my goals" button has no explanation of what it creates or whether it duplicates tasks if clicked twice. **(verify)**
- **GO4 [M]** Goal card: title, `current/target unit`, due date, ✓, ✕, progress bar, Edit, and a grey footnote "tracked automatically since …" repeated on every goal. State once at the top.
- **GO5 [M]** Add-goal form: title, metric select, target number, topic select, due date, all placeholder-labelled (G15); the due date input has no label.
- **GO6 [L]** Overdue goals/to-dos aren't highlighted; no sorting by due date; completed to-dos stay in the list with strike-through, no collapse.

### 2.15 Notifications `/notifications` (S, I, A)
- **N1 [H]** Bell + dropdown is the standard pattern (G1). A full page for a short list is a heavy detour; unread count lives as a red pill in the sidebar.
- **N2 [M]** Unread vs read differ only by muted colour; no unread dot, no per-item "mark read"; only "Mark all read". Items don't become read when clicked through their link.
- **N3 [L]** List limit 50 with no grouping by day; timestamps as `toLocaleString()` rather than "2 h ago".
- **N4 [L]** Only the title is a link; the whole row should be clickable.

### 2.16 Profile `/profile` (S)
- **PF1 [M]** 11 fields in one single column, no grouping. → sections Basics / Targets / Links, two columns on desktop.
- **PF2 [M]** Year is a free number input (should be 1–4 select); CGPA a free number (no 0–10 bounds shown); target roles/companies are comma text (chips would show what was recognised).
- **PF3 [M]** Header line prints raw `role: student` next to the email. → role badge.
- **PF4 [M]** No "profile completeness" nudge (this data drives admin cohort filters and interviewer context), and no confirmation after Save (G16).
- **PF5 [L]** No photo/avatar, which the planned avatar menu would want.
- **PF6 [M]** First-time users land here after sign-up with no explanation of why to fill it.

### 2.17 Settings `/settings` (S)
- **ST1 [M]** Account block is read-only info; password change works (current-password check, mismatch message, "Password updated" in green: this is the best feedback in the app). Three password fields have no show/hide.
- **ST2 [M]** "Sign out everywhere" has no confirm, while the sidebar "Sign out" signs out only this device; the difference isn't explained near the sidebar button.
- **ST3 [L]** Settings and Profile are two pages for one concept (account). → single Account page with tabs.
- **ST4 [L]** Nothing for notification preferences, theme, or data export/delete (listed as future work, fine).

### 2.18 Admin `/admin` (A)
- **AD1 [M]** Filters (branch, year) need pressing **Filter** (GET form), no auto-apply, no "clear". Selected values persist (good).
- **AD2 [H]** Student table: not sortable, not searchable, no row click-through, no export. Admin gets the cohort at a glance but cannot ask "who is weakest?" without scanning 9 columns.
- **AD3 [M]** "Weakest topics across this cohort" is a sentence; a small bar chart would read faster.
- **AD4 [M]** Interviewer applications sit below the table; pending ones are easy to miss. The section headed "Approved interviewers" also lists **revoked** people below (mixed under one heading).
- **AD5 [M]** Approve/Reject/Revoke act immediately with no confirm (G17), and the page gives no confirmation.
- **AD6 [L]** Non-admins see "Admins only." as muted text instead of a proper 403 page (the link is hidden, so only reachable by URL).
- **AD7 [L]** Table headers are `text-xs muted`; numeric columns left-aligned.

### 2.19 Shared components
- **C1 [M]** `Button` sizes (28/32/36 px) vs `Input` (32 px) vs `select` (36 px): misaligned rows (G20).
- **C2 [L]** `Badge` is used for status, difficulty, tech stack, and skill level with different styles per page.
- **C3 [L]** `Progress` bars have no numeric label by default; used with a separate number on each page.
- **C4 [L]** `EditBox` (details/summary) is a good no-JS idea but should be a icon+dialog (G18).
- **C5 [L]** `ChartCard`/`Tile` are good shared primitives; `Tile` has no trend indicator slot.
- **C6 [L]** `WidgetToggles` uses localStorage + `useSyncExternalStore` (correct for SSR) but is the only personalisation in the app (D2).

---

## 3. Requested redesigns (from the owner)

### 3.1 Projects: list → detail (PJ1, PJ2, PJ3, PJ4, PJ5, PJ6, CB1)
```
/projects                                   /projects/[id]
+--------------------------------------+    +----------------------------------------------+
| Projects            [ + New project ]|    | ← Projects                                   |
| [All][Idea][Active][Completed]  🔍   |    | PlacePrep  [Active ▾]   GitHub ↗  ✎  🗑       |
|--------------------------------------|    | React · Supabase · Tailwind                  |
| PlacePrep        Active   3/5  ████  |    | [Overview] [Milestones] [Code]               |
| Placement tracker…  React Supabase   |    |----------------------------------------------|
|--------------------------------------|    | Overview: description, tech stack, progress  |
| ChatBot          Completed  5/5 ████ |    | Milestones: checklist, add, edit, due dates  |
| …                                    |    | Code: the GitHub-style browser (today's      |
+--------------------------------------+    |        /projects/[id]/code/…, same route)    |
```
- List row = title, one-line description, tech badges, status badge, milestone ratio + mini bar, GitHub icon. Entire row is the link. Filter by status; search by title.
- "New project" opens a dialog (labels visible, tech stack chips).
- Detail = header with status dropdown that saves on change, edit, delete (with confirm), GitHub link; tabs Overview / Milestones / Code. **Browse code appears only here.** Keep the existing `/projects/[id]/code/[[...path]]` route so links don't break; the Code tab can link to it or embed it.
- Skills block moves to Profile (PJ6).

### 3.2 Combine pages to reduce clutter (LG1, I1, ST3, GO1)
| Today | Becomes |
|-|-|
| DSA + Problem log + CSV import | **Practice**: tabs `Roadmap · My solves · Import` |
| Profile + Settings | **Account** (avatar menu): tabs `Profile · Security · Sessions` |
| Goals page (streak + plan + goals + to-dos) | tabs `Today · Goals · Checklist` |
| Interviews (5 sections) | role-aware tabs (I1) |
| Notifications page | bell dropdown + "View all" |
| Dashboard (4 groups) | tabs `Overview · Coding · Interview & aptitude · Peers` |

### 3.3 Relocate Notifications / Profile / Settings (G1, G5, N1)
Top bar, right aligned: `🔔 (badge, dropdown of 5)` and `avatar ▾ → Profile, Settings, Admin (A only, with pending count), Sign out`. Sidebar becomes: Dashboard, Practice, Aptitude, Interviews, Projects, Goals.


### 3.4 Screenshot pass: what the running app showed

Captured as the demo student (Aarav) and demo admin on 2026-12-18. Files in `docs/screenshots/`.

| Page | Screenshot |
|-|-|
| Login | ![login](screenshots/01-login.jpg) |
| Profile (landing page after sign-in) | ![profile](screenshots/02-profile.jpg) |
| Dashboard: top | ![dash](screenshots/03-dashboard-top.jpg) |
| Dashboard: coding | ![dash](screenshots/04-dashboard-coding.jpg) |
| Dashboard: trends | ![dash](screenshots/05-dashboard-trends.jpg) |
| Dashboard: peers | ![dash](screenshots/06-dashboard-peers.jpg) |
| DSA | ![dsa](screenshots/07-dsa.jpg) |
| Roadmap | ![roadmap](screenshots/08-roadmap.jpg) |
| Problem | ![problem](screenshots/09-problem.jpg) |
| Problem after Run | ![run](screenshots/10-problem-run.jpg) |
| Problem log | ![log](screenshots/11-log.jpg) |
| Aptitude | ![apt](screenshots/12-aptitude.jpg) |
| Quiz in progress | ![quiz](screenshots/13-quiz.jpg) |
| Interviews | ![int](screenshots/14-interviews.jpg) |
| Interview detail | ![intd](screenshots/15-interview-detail.jpg) |
| Projects (top) | ![proj](screenshots/16-projects-top.jpg) |
| Projects (bottom) | ![proj](screenshots/17-projects-bottom.jpg) |
| Code browser | ![code](screenshots/18-code-browser.jpg) |
| Goals (top) | ![goals](screenshots/19-goals-top.jpg) |
| Goals (bottom) | ![goals](screenshots/20-goals-bottom.jpg) |
| Notifications | ![notif](screenshots/21-notifications.jpg) |
| Settings | ![set](screenshots/22-settings.jpg) |
| Admin | ![admin](screenshots/23-admin.jpg) |
| Admin (bottom) | ![admin](screenshots/24-admin-bottom.jpg) |
| Admin's own Dashboard | ![adash](screenshots/25-admin-as-student-dashboard.jpg) |

New or confirmed findings:

- **V1 [H] Demo dead end: "Browse code" fails for the seeded project.** The seed project's GitHub URL is fake (`github.com/aarav.sharma/campus.placement.tracker`), so the link shows on the card but the page says "Not found - the repo may be private or the path doesn't exist" with no action. This is exactly the feature you want to show. → seed a real public repo; show "Browse code" only when the repo resolves; error state gets an "Open on GitHub" button (screenshot 18).
- **V2 [M] Wasted width on wide screens.** At 1536 px every page except Admin hugs the left: DSA, Log, Aptitude, Projects, Goals, Interviews, Settings use `max-w-3xl/xl` and leave 40-60% of the screen empty; Dashboard stops about 250 px short of the right edge (screenshots 03, 07, 11, 12, 14). → centre the content or use the width (two-column layouts).
- **V3 [M] Sidebar scrolls away (confirmed).** On the scrolled Dashboard and Admin screenshots the left column is blank: no navigation and no Sign out until you scroll back up (G4).
- **V4 [M] Chart defects on the Dashboard (05).** Aptitude chart x-axis repeats dates (12-08, 12-08, 12-09, 12-09 ... because several quizzes happen per day); the interview score chart has only two points, uneven y ticks (0, 2, 4, 5) and x labels only at the ends; the radar's centre axis numbers are garbled/overlapping.
- **V5 [M] Peer comparison reads badly (06).** Bars show percentile only (Readiness and Streak both ~100) with no value labels, while the real numbers (You 66% vs cohort 31%) are in a table below. A percentile of 100 for everything looks like a bug. → label bars with "you / cohort avg", or use a simple "you vs average" paired bar.
- **V6 [M] Verbal aptitude tile missing (confirms D7).** Tiles show Quantitative 88% and Logical 73%; Verbal 94% appears only in the table below.
- **V7 [L] Raw lowercase values:** "Top language: python", "python 15 · java 7 · javascript 6". → proper case.
- **V8 [M] Progress bars carry no meaning.** All bars are plain white on near-black: a completed project (17), a 13/18 goal (19) and an empty topic look the same; nothing is green/amber/red. → colour by state, add the number next to each bar (C3).
- **V9 [M] Four date formats on one app:** ISO `2026-12-13` (milestone/goal due), `14/12/2026` (log), `11/12/2026, 12:17:55 pm` with seconds (interviews), `8/12/2026` without padding (goal "tracked since"), and date inputs `dd-mm-yyyy`. In `d/m` vs `m/d` terms `8/12/2026` is ambiguous. → one date formatter, e.g. "14 Dec 2026".
- **V10 [M] Projects card layout (16, 17).** The card's "Edit" link floats alone above the progress bar; every milestone has its own "Edit" on a second line so each row is twice as tall as needed; Skills show nearly everything as "Intermediate" so the panel doesn't discriminate. Only one project in the demo data, so the list/detail redesign must also be checked with 0, 1 and 8 projects.
- **V11 [H] Run gives no pass/fail (10).** Running the starter code prints `Run: ok` and `None`; because nothing compares it with the sample output, a wrong answer reads as success. "Run: ok" is a raw status string. → after Run, show "Sample output expected 6, got None ✗" / "✓ matches". (The comparison exists in code but did not appear here: **verify** why `expected` was missing.)
- **V12 [L] Problem page fits at 720 px height but only just (09, 10):** toolbar + 420 px editor + custom-input line + result panel reach the bottom edge; a long output pushes the verdict off-screen (PR1 stands).
- **V13 [M] Admin is treated as a student (23-25).** The admin sees the full student sidebar and lands on empty student pages (Dashboard 0/100, 0-day streak). Admin's home should be the cohort page, and student-only items (DSA, Aptitude, Goals) should be hidden or demoted. The "Approved interviewers" list also contains the admins ("Harish R", "Demo Admin") with no action, mixed with interviewers.
- **V14 [M] Incomplete sign-ups show as blanks.** The cohort table's last row, "DUSHYANTH RAJ" (all caps, em-dashes for college/branch/year, 0% everything), is a real sign-up that skipped the profile; admins can't tell. → "Profile incomplete" badge; and the new-user flow should push to Profile with a reason (PF6).
- **V15 [M] Notifications are empty for the main demo user (21):** one tiny "Nothing yet." row and an enabled "Mark all read" button. The headline feature (bell + badge) isn't shown in the demo. → seed 3-4 notifications for Aarav, disable the button when none are unread, and give the empty state a message.
- **V16 [L] Seed-data oddities judges may notice (11):** "Trapping Rain Water" tagged *Binary Search · easy*, "Valid Parentheses" tagged *hard*, "LRU Cache" under *Arrays*. → fix the seed so topic/difficulty are believable.
- **V17 [M] Dev-mode artefacts.** The Next.js "N" dev badge shows bottom-left on every page and each first visit took 3-10 s ("Rendering…") while routes compiled. For the demo, run `npm run build && npm start` (per project context) so it is fast and badge-free.
- **V18 [L] Quiz in progress (13):** the sticky header with the timer works well; question text is small (14 px) and the answer rows stretch only to half the screen; no progress indicator (Q1).
- **V19 [L] Login (01) confirmed:** placeholders only, two competing headings, and after sign-in the user lands on Profile (02), not the Dashboard (L2).

---

## 4. To-do list

Deadline 14:20. Estimates are for one person. Priority: **P1** do now · **P2** if time · **P3** after demo / pitch slide "next steps".

| Pri | ID | Task | Fixes | Est. | Status |
|-|-|-|-|-|-|
| P1 | T1 | Font: `--font-sans: var(--font-geist-sans)` | G9 | 2 min | **done**, verify visually |
| P1 | T2 | Projects list page (compact repo-style rows, status filter, New project dialog) | PJ1 PJ3 PJ5 | 30 min | todo |
| P1 | T3 | Project detail page with tabs Overview / Milestones / Code; move milestones, edit, delete here; Browse code only here | PJ2 PJ4 CB1 | 40 min | todo |
| P1 | T4 | Relocate Notifications / Profile / Settings / Sign out (top bar: bell dropdown + avatar menu; sidebar study-only) | G1 G5 N1 | 40 min | todo (cheap version: group them at sidebar bottom, 10 min) |
| P1 | T5 | Sidebar: active highlight, sticky | G2 G4 | 10 min | todo (part of T4) |
| P1 | T6 | Login redirect: returning → `/dashboard`; page titles per route | L2 G8 G13 | 15 min | todo |
| P1 | T7 | `loading.tsx` (dashboard, admin, code browser) + `error.tsx` + `not-found.tsx` | G23 G24 | 20 min | todo |
| P1 | T8 | Interview score form: no default of 3, require all five | ID3 | 10 min | todo |
| P2 | T9 | Toast + pending state + delete confirmation (shared helper) | G16 G17 AD5 ID6 | 40 min | todo |
| P2 | T10 | Visible labels on all forms (shared `Field` wrapper) | G15 | 30 min | todo |
| P2 | T11 | Merge Problem log into DSA as tabs; add delete for logged solves; filter + pagination | LG1 LG2 LG3 LG4 | 45 min | todo |
| P2 | T12 | Problem page split-pane with docked result, prev/next, Ctrl+Enter run, reset code | PR1 PR3 PR4 | 45 min | todo |
| P2 | T13 | Quiz: confirm submit with blanks, progress count, explanations on result | Q1 Q2 Q4 | 30 min | todo |
| P2 | T14 | Move Skills block to Profile with threshold tooltip | PJ6 | 10 min | todo |
| P2 | T15 | Dashboard tabs; fix `.slice(0, 2)` aptitude tile; drop duplicate peer table | D3 D7 D10 | 30 min | todo |
| P2 | T16 | Interviews: role-aware tabs, move "Become an interviewer" to Profile | I1 I4 | 30 min | todo |
| P2 | T17 | Mobile sidebar (hamburger slide-over), 44 px touch targets | G3 G19 | 25 min | todo |
| P3 | T18 | Goals tabs; rename To-dos; explain "Generate from my goals" | GO1 GO3 GO4 | 30 min | todo |
| P3 | T19 | Profile + Settings merged into Account; grouped profile form, chips, completeness | PF1 PF2 PF4 ST3 | 40 min | todo |
| P3 | T20 | Admin: sortable/searchable table, click-through, CSV export, pending badge, fix "Approved" heading | AD1 AD2 AD4 | 40 min | todo |
| P3 | T21 | Imported-data analytics (per platform/difficulty/topic) on My solves | LG5 | 45 min | todo |
| P3 | T22 | Code browser: README render, syntax highlighting, loading skeleton | CB2 CB3 | 60 min | todo |
| P3 | T23 | Shared `PageShell` widths, `Select`, `Badge` styles, heading scale | G11 G12 G20 C1 C2 | 40 min | todo |
| P3 | T24 | Accessibility pass: contrast, focus rings, checkbox roles, emoji → icons | G21 G22 G26 G27 G28 | 40 min | todo |
| P1 | T25 | Seed: real public GitHub repo for the demo project; hide "Browse code" if repo not found; "Open on GitHub" on the error | V1 | 10 min | todo |
| P1 | T26 | Run shows pass/fail vs sample output (investigate missing `expected`) | V11 | 15 min | todo |
| P1 | T27 | Seed notifications for demo student; disable "Mark all read" when none unread | V15 | 10 min | todo |
| P1 | T28 | Seed data: believable topics/difficulty for logged solves; one more project or two | V16 V10 | 10 min | todo |
| P2 | T29 | Dashboard chart fixes: dedupe date labels, interview y-axis ticks, radar axis labels, peer chart value labels, Verbal tile | V4 V5 V6 | 30 min | todo |
| P2 | T30 | One date formatter everywhere ("14 Dec 2026") | V9 | 15 min | todo |
| P2 | T31 | Content width: centre pages / use two-column layouts on wide screens | V2 | 20 min | todo |
| P2 | T32 | Progress bars coloured by state with numbers | V8 C3 | 15 min | todo |
| P2 | T33 | Admin: land on /admin, hide student-only nav, "profile incomplete" badge, split interviewers from admins | V13 V14 | 25 min | todo |
| P3 | T34 | Proper-case language names; misc polish | V7 | 5 min | todo |
| P3 | T35 | Test on a real phone width (Chrome DevTools device mode); not testable in this pass | G3 | 15 min | todo |

**What fits before 14:20:** T1 is done. T2 + T3 + T4(cheap) + T6 + T8 ≈ 105 min, so it does **not all fit**. Smallest demo-worthy slice: **T3 + T2 simplified, T4 cheap, T6, T8** (about 80 min), everything else goes on the pitch slide as next steps.

## 5. Decisions needed
1. Top bar (T4, 40 min) or cheap bottom-of-sidebar group (10 min) for the relocation?
2. Merge Problem log into DSA now (T11) or after the demo?
3. Which P1 items do you want first given the clock?

## 6. Implementation status (updated 13:42)

**Done and checked in the browser:** theme (indigo hero colour + amber accent on neutral near-black; Geist; text scales with window width via `clamp()` on the root font size), cursor-following glow on cards/rows, glow on buttons/inputs/nav, visible focus rings, sticky sidebar with active-page highlight, grouped navigation (Prepare / Account), mobile slide-over menu (code only, not testable here), centred content, plain-language page intros, login → Dashboard for returning users with visible field labels, Dashboard 4th tile (Verbal) + capitalised language, notifications empty state + disabled "Mark all read", interview score no longer defaults to 3, Run now shows ✓/✗ against the sample, Projects list → detail (Overview / Milestones / Code, Browse code only on the detail page), Skills moved to Profile, code-browser error page with next steps. (T1, T2, T3, T5 partly T4 / T6 / T8 / T26 / V6 / V7 / V15 empty-state.)

**Also done by 14:05 (checked in the browser):** seed re-run with real public GitHub repos for the demo projects (Express, next-learn, Stockfish, bchiang7/v4; the "idea" project has none on purpose; swap for the team's own repos if wanted), believable logged-solve topics/difficulties, 3 notifications per demo student, one date format everywhere ("18 Dec 2026"), delete for logged solves, confirm-before-delete on goals/tasks/log, Problem log folded into DSA practice (tab strip, sidebar item removed), admin sign-in lands on the cohort page, 404 / error / loading pages, dashboard chart fixes (one point per day, 0-5 ticks, labelled peer bars, no duplicate table, radar numbers removed).

**Not done:** toasts after saving, confirm dialogs on Admin approve/revoke and interview cancel, sortable/searchable admin table, imported-data analytics, README/syntax highlighting in the code browser, true mobile test, top-bar variant of the account links, shared `Select`/`PageShell` components.
