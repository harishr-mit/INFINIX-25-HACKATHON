export type Platform = "leetcode" | "codeforces" | "github" | "builtin";

const META: Record<Platform, { label: string; color: string; icon: React.ReactNode }> = {
  leetcode: { label: "LeetCode", color: "oklch(0.8 0.16 75)", icon: <path d="M13.5 3 5.6 11a3 3 0 0 0 0 4.2l3.4 3.4a3 3 0 0 0 4.2 0l2-2M10 12.5h9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> },
  codeforces: { label: "Codeforces", color: "oklch(0.7 0.15 245)", icon: <path d="M5 10h3v10H5zM10.5 4h3v16h-3zM16 13h3v7h-3z" fill="currentColor" /> },
  github: { label: "GitHub", color: "oklch(0.92 0.01 275)", icon: <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.9.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z" fill="currentColor" /> },
  builtin: { label: "PlacePrep", color: "oklch(0.74 0.17 285)", icon: <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor" /> },
};

/** Brand-tinted icon (and optional label) for a data source. `size` is the icon px. */
export function PlatformBadge({ platform, size = 16, label = true, className }: { platform: Platform; size?: number; label?: boolean; className?: string }) {
  const m = META[platform];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${className ?? ""}`} style={{ color: m.color, background: `color-mix(in oklch, ${m.color} 14%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${m.color} 28%, transparent)` }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>{m.icon}</svg>
      {label && m.label}
    </span>
  );
}
export const platformColor = (p: Platform) => META[p].color;
