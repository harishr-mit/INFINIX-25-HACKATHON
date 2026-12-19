"use client";
import { useEffect, useRef, useState } from "react";

/** Counts up from 0 to `value` once on mount (instant under prefers-reduced-motion). Renders final value on the server. */
export function AnimatedNumber({ value, decimals = 0, duration = 900, prefix = "", suffix = "", className }: {
  value: number; decimals?: number; duration?: number; prefix?: string; suffix?: string; className?: string;
}) {
  const [shown, setShown] = useState(value);
  const first = useRef(true);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const id = setTimeout(() => setShown(value), 0); return () => clearTimeout(id); }
    const from = first.current ? 0 : shown; first.current = false;
    const t0 = performance.now(); let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setShown(from + (value - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);
  return <span className={`tabular-nums ${className ?? ""}`}>{prefix}{shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>;
}
