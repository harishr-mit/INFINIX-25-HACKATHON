# 01 Profile and settings

Code: `src/app/profile/page.tsx`, `src/components/activity-heatmap.tsx`, `src/app/projects/skills-panel.tsx`, `src/lib/analytics/skills.ts`, `src/app/settings/*`

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| PROF-01 | Open `/profile` as S | Header shows name, role chip, `branch · Year n · college`, email, initials avatar | M | |
| PROF-02 | Save all 10 fields (name, college, branch, year, CGPA, roles, companies, resume, GitHub, LinkedIn) | Persisted after reload | M | |
| PROF-03 | Target roles `"SDE, Data Analyst"` | Stored as 2 items, shown comma-separated after reload | M | |
| PROF-04 | Target roles with extra commas/spaces `" a ,, b ,"` | Empty items dropped | M | |
| PROF-05 | Clear year and CGPA, save | Stored as null, no error | M | |
| PROF-06 | CGPA `8.75` | Keeps 2 decimals | M | |
| PROF-07 | Resume/GitHub/LinkedIn set | Links appear in header, open in new tab | M | |
| PROF-08 | "Profile complete" % | 0 filled fields = 0%, all 10 = 100%, updates after save | M | |
| PROF-09 | Initials for name `"Aarav Mehta"`, empty name (falls back to email) | `AM`; email-based initials | M | |
| PROF-10 | URL field with non-URL text | Browser blocks submit (`type=url`) | M | |
| PROF-11 | Student edits another profile via crafted request | Only own row changes (RLS) | A | |
| HEAT-01 | Activity heatmap for S (14-day streak) | Cells filled for active days, intensity grows with activity | M | |
| HEAT-02 | Heatmap for a brand-new user | Empty grid, no error | M | |
| HEAT-03 | Heatmap counts submissions, manual solves, quiz attempts | Each source adds to its day | M | |
| HEAT-04 | Heatmap hover/tooltip | Shows date and count | M | |
| SKILL-01 | Skills panel for S | Skills listed as rows with level | M | |
| SKILL-02 | Skills for new user | Empty state, no crash | M | |
| SKILL-03 | Skills derive from projects' tech stack + solved topics | Adding a project with stack `React` adds/raises React | M | |
| SET-01 | `/settings` for email user | Password form + "Sign out everywhere" shown | M | |
| SET-02 | Change password: correct current, matching new ≥ 6 | "Password updated."; old password no longer works | M | |
| SET-03 | Change password: wrong current | "Current password is wrong." | M | |
| SET-04 | Change password: new ≠ repeat | "New passwords don't match." | M | |
| SET-05 | Sign out everywhere | All sessions invalid (second browser kicked on next request) | M | |
