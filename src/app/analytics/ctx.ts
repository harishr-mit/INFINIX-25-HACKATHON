import type { Unified } from "@/lib/analytics/unified";
import type { Dataset } from "@/lib/analytics/readiness";

export type ProjectRow = { id: number; title: string; status: string | null; tech_stack: string[] | null; github_url: string | null; created_at: string };
/** Everything a tab needs: unified cross-platform data + the user's built-in dataset + built-in streak/projects. */
export type Ctx = {
  u: Unified; ds: Dataset; streak: { current: number; longest: number; days: Set<string> };
  projects: ProjectRow[]; milestones: { project_id: number; done: boolean }[];
};
