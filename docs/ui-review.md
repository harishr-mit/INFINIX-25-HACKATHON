# UI review: PlacePrep (2026-12-18 15:05, logged in as aarav@, desktop 1536px, dev server)

Ranked worst first. Every item was seen in the real browser unless marked (code).

## A. Demo-killers
1. **Mock interviews page crashes** ("Something went wrong"). Cause: uncommitted, in-progress edit (15:01) made `src/components/ui/button.tsx` `"use client"`, and the server page `src/app/interviews/page.tsx` calls `buttonVariants()`. At 15:01 Goals and projects/[id] also had JSX parse errors (`<SubmitBtn>…</button>`); both load again by 15:10.
2. **The demo data contradicts itself**, and judges will notice:
   - Readiness shows **40**; your notes say Aarav = 72.
   - Settings: "Member since 18/12/2026" (today), yet a 14-day streak and a welcome notification dated 13 Dec.
   - Dashboard "Today's plan 0/5" cuts off at 3 items with no "+2 more".
   - Goal "Solve 18 problems: 16/18", while the dashboard says **21 solved**. That is by design (goals count built-in accepts since the goal was created), but nothing on screen explains it.
   - Project "Campus Placement Tracker" is **Active** with milestones **4/4**.
   - Full aptitude mock: "best 100% · last **13%**".
3. **Junk test data in the demo account**: interview "mock 1 · therila · dfd".

## B. Information design (the analytics are the pitch, and they mislead)
4. **Peer comparison chart lies visually**: bars are percentiles but the labels are raw values ("you 40% vs avg 17%"). Three of the four bars are maxed at 100 and look identical. With a cohort of 7, a percentile means little. The table under the chart repeats the same numbers.
5. **Two different interview rubrics**: the radar uses 5 criteria, while the bar chart and the feedback page use 10 *different* ones (Communication Skills, Clarity of Thought…).
6. **Skills panel: bar length contradicts the label**: React/Node/MongoDB bars are ~10% full but labelled "Intermediate". Python's bar is full and labelled "Advanced".
7. **Dashboard is a 5-screen wall with no hierarchy**: four sections, every card the same weight. Aptitude is shown 3 times (stat tiles + "Aptitude by area" table + line chart). The readiness card is half empty.
8. **"Focus next: your 5 weakest topics"** shows 5 untouched topics at 0%, "No problems solved yet". That is "not started", not "weak", and none of them links to the topic.
10. **Heatmap**: 50 weeks of dead grey with 2 green columns, and the grid ends at ~80% of the card width, leaving a dead strip on the right.

## C. Consistency
11. **Content width changes on every page** (dashboard ~1040px, projects ~910, code list ~780, notifications ~685, topic roadmap ~650, settings ~585). The page jumps around as you navigate.
12. **Naming leftovers**: the nav says "Code" but the back link says "← DSA". The "Mock interviews" page (peer booking) has two buttons labelled **"Mock Interview"** that go to a *different* feature (logged experiences), also titled "Mock Interview".
13. **Three date formats**: `12-05` (charts), `18/12/2026` (settings), `18 Dec 2026, 10:43 am` (elsewhere). Durations are raw seconds ("avg 301s") next to "10 min".
14. **Copy bugs**: "Solve 1 problem(s)", "80/80 % · Quiz accuracy (%)", lowercase "python 16 · java 7" under "Python", literal backticks "\`solve\`" on the problem page. Title Case ("Generate Feedback Link", "+ Add Interview Experience") is mixed with sentence case everywhere else.
15. Aptitude list has no progress bars, while the identical-looking Code list does.
16. The notes textarea uses a one-off monospace ruled-paper style.

## D. Interaction
17. **Problem page**: the editor shows ~13 lines, and the test-case box gets as much height as the editor. The sidebar keeps 260px on the one screen that needs width. The starter code exposes stdin-parsing boilerplate.
18. **Goals board noise**: every card is "Medium" (a label that never varies is noise). Tiny underlined "Edit" and loose "auto-tracked" text sit on their own lines, plus ghosted ←/→ arrows. The two forms under the board have no heading and no labels: placeholders only, and two unlabelled date pickers.
19. **Today's plan duplicates**: "Solve 2 problems (goal: Practice Arrays)" and "Solve 1 problem(s) in Arrays (goal: Practice Arrays)".
20. **Notifications aren't actionable**: "Check the time and meeting link" has no link, and "close to finishing a goal" doesn't say which goal.
21. **"Delete interview"** is styled exactly like "Edit", right next to it.
22. Placeholder-only fields in Settings → Password. The sign-in form shows "(at least 6 characters)", which is a sign-up rule.
23. Projects: "+ New project" sits alone in an empty bordered strip, and the page is ~75% empty.
24. Login: the brand is tiny grey text. A logged-in user visiting /login isn't redirected to the dashboard.

## E. Demo hygiene
25. In `npm run dev` the Next "N" badge overlaps "Sign out" and shows a red "1 Issue" pill. Each navigation took 5–15 s, and twice it froze the tab long enough to drop the browser extension. **Demo from `npm run build && npm start`.**

## Not checked
Mobile widths (Chrome refused to resize the window), interviewer/admin views, /log, light mode, the problem page's Run/Submit flow, the Code page's other tabs (All problems, My solves), /feedback/[token], whether the "Show:" chips look different when switched off.
