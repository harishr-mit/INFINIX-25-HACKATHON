import { useId, type ReactNode } from "react";

/** Radial progress / gauge. value 0–100; animated stroke draw (CSS). children = centre content, default the rounded value. */
export function Ring({ value, size = 120, stroke = 10, color = "brand", children, className }: {
  value: number; size?: number; stroke?: number; color?: "brand" | "success" | "warning" | "danger"; children?: ReactNode; className?: string;
}) {
  const id = useId();
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const solid = { success: "var(--success)", warning: "var(--warning)", danger: "var(--destructive)" }[color as string];
  return (
    <div className={`relative inline-grid place-items-center ${className ?? ""}`} style={{ width: size, height: size }} role="img" aria-label={`${Math.round(v)} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="var(--violet)" /><stop offset="100%" stopColor="var(--cyan)" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="oklch(1 0 0 / 0.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={solid ?? `url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} className="ring-arc" style={{ ["--ring-len" as string]: c, filter: "drop-shadow(0 0 6px oklch(0.66 0.2 285 / 0.5))" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children ?? <span className="text-2xl font-semibold tabular-nums">{Math.round(v)}</span>}</div>
    </div>
  );
}
