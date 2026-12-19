"use client";
import { useEffect, useState } from "react";

const fmt = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s % 60}s`;
};

/** Live countdown to an ISO time; renders empty until mounted to avoid hydration mismatch. */
export function Countdown({ to, className }: { to: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const tick = () => setNow(Date.now()); const t0 = setTimeout(tick, 0), t = setInterval(tick, 1000); return () => { clearTimeout(t0); clearInterval(t); }; }, []);
  return <span className={`tabular-nums ${className ?? ""}`}>{now === null ? "…" : fmt(+new Date(to) - now)}</span>;
}
