"use client";
import { useEffect } from "react";

/** Moves a soft spotlight inside whichever card/row the pointer is over (CSS in globals.css reads --mx/--my). */
export function CursorGlow() {
  useEffect(() => {
    const on = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(".rounded-lg.border, .rounded-xl.border, .glass");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", on, { passive: true });
    return () => document.removeEventListener("pointermove", on);
  }, []);
  return null;
}
