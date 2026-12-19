// Normalized shapes for external platforms. All dates are "YYYY-MM-DD" (UTC) unless named *At / *Ts.
export type Day = { date: string; count: number };
export type PlatformResult<T> = { data: T; source: "live" | "fixture"; fetchedAt: string };
export type Handles = { leetcode?: string; codeforces?: string; github?: string };

export type LeetCodeStats = {
  handle: string;
  realName: string | null; avatar: string | null; ranking: number | null; country: string | null; company: string | null; school: string | null;
  solved: { all: number; easy: number; medium: number; hard: number };
  totals: { all: number; easy: number; medium: number; hard: number }; // problems available per difficulty
  acceptanceRate: number | null; // % of submissions accepted
  beatsPercentage: { easy: number | null; medium: number | null; hard: number | null };
  submissionsBy: { difficulty: string; count: number; submissions: number }[];
  tags: { tag: string; slug: string; solved: number; level: "fundamental" | "intermediate" | "advanced" }[];
  contest: { attended: number; rating: number | null; globalRanking: number | null; totalParticipants: number | null; topPercentage: number | null; badge: string | null } | null;
  contestHistory: { title: string; ts: number; rating: number; ranking: number; solved: number; totalProblems: number; trend: string }[]; // attended only
  calendar: Day[]; // submission calendar, one entry per active day
  streak: number; // current streak per LeetCode
  maxStreak: number; // longest streak computed from calendar
  totalActiveDays: number;
  activeYears: number[];
  recentAc: { title: string; slug: string; ts: number }[]; // up to 20
  languages: { language: string; solved: number }[];
  badges: { name: string; icon: string | null; ts: string | null }[];
};

export type CodeforcesStats = {
  handle: string;
  avatar: string | null; country: string | null; city: string | null; organization: string | null;
  rating: number | null; maxRating: number | null; rank: string | null; maxRank: string | null;
  friendOf: number; contribution: number; registeredAt: number; // epoch seconds
  contests: number;
  ratingHistory: { contestId: number; name: string; ts: number; rank: number; oldRating: number; newRating: number; delta: number }[];
  bestRank: number | null; maxUp: number | null; maxDown: number | null;
  totalSubmissions: number;
  solved: number; // unique problems with an OK verdict
  solvedByTag: { tag: string; solved: number }[]; // desc
  solvedByRating: { rating: number; solved: number }[]; // asc, rating 0 = unrated
  verdicts: { verdict: string; count: number }[]; // desc
  languages: { language: string; submissions: number; solved: number }[];
  calendar: Day[]; // submissions per day (all verdicts)
  acCalendar: Day[]; // accepted submissions per day
  streak: number; maxStreak: number; totalActiveDays: number;
  recentSolved: { name: string; contestId?: number; index: string; rating?: number; ts: number }[]; // up to 20
};

export type GitHubStats = {
  handle: string;
  name: string | null; avatar: string | null; bio: string | null; company: string | null; location: string | null; blog: string | null;
  followers: number; following: number; publicRepos: number; createdAt: string;
  stars: number; forks: number; watchers: number; openIssues: number;
  languages: { language: string; bytes: number; repos: number }[]; // desc by bytes (top repos)
  repoLanguages: { language: string; repos: number }[]; // by primary language, all fetched repos
  topics: { topic: string; repos: number }[];
  repos: { name: string; description: string | null; url: string; stars: number; forks: number; language: string | null; pushedAt: string; createdAt: string; topics: string[]; sizeKb: number }[]; // non-fork, by pushed desc
  topRepos: GitHubStats["repos"]; // by stars desc, max 6
  contributions: { total: number; commits: number; pullRequests: number; issues: number; reviews: number; repositories: number } | null;
  calendar: Day[]; // last ~12 months of contributions (every day)
  streak: number; maxStreak: number; activeDays: number;
};
