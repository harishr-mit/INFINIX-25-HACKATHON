# ⏰⏰⏰ HARD DEADLINE: ~4 HOURS TOTAL — ENDS ≈ 2026-12-18 14:20 ⏰⏰⏰
# 🚨 EVERY DECISION MUST FIT THIS LIMIT. CHECK THE CLOCK (hook `Now:`) EVERY PROMPT. 🚨
# 🚨 CUT SCOPE BEFORE MISSING THE DEADLINE. A WORKING DEMO BEATS A HALF-BUILT FEATURE LIST. 🚨

# CLAUDE.md (local-only; agent rules shared by all projects live in the first import)
@~/.claude/project-rules.md
@.claude/project-context.md
@.claude/user.md
@.claude/dictionary.md

## Project-specific rules
- Build phase by phase from `docs/PLAN.md` (P0–P7, time-boxed). Tick tasks in `.claude/tasklist.md`.
- Scope source of truth: `docs/REQUIREMENTS.md` (tiers B/S/F). Build only B; S = seed/stub; F = pitch slide only.
- Check the clock (hook `Now:`) against the 14:20 deadline at the start of every phase; overrun → apply the plan's cut list.
- Work in this folder, not a git worktree (CLAUDE.md and .claude/ are gitignored and would be missing there).
- Secrets only in `.env.local`; never print or commit keys.
