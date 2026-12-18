"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Top loading bar + spinning circle in the tab (favicon and title) from the moment an internal link is clicked until the new page arrives. */
const FRAMES = ["◐", "◓", "◑", "◒"];
const TITLE_SPIN = /^[◐◓◑◒] /;

export function NavProgress() {
  const path = usePathname();
  const qs = useSearchParams().toString();
  const [busy, setBusy] = useState(false);
  // new page arrived (setTimeout keeps the lint rule against sync setState in effects happy, same as sidebar.tsx)
  useEffect(() => { const id = setTimeout(() => setBusy(false), 0); return () => clearTimeout(id); }, [path, qs]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      setBusy(true);
    };
    document.addEventListener("click", onClick, true); // capture: runs before Link calls preventDefault
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useEffect(() => {
    if (!busy) return;
    // tab spinner: a rotating arc drawn into the favicon, plus a turning circle glyph in the title
    const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')];
    const saved = links.map((l) => l.href);
    const link = links[0] ?? document.head.appendChild(Object.assign(document.createElement("link"), { rel: "icon" }));
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const g = c.getContext("2d")!;
    const base = document.title.replace(TITLE_SPIN, "");
    let i = 0;
    const tick = () => {
      g.clearRect(0, 0, 32, 32);
      g.lineWidth = 4; g.lineCap = "round";
      g.strokeStyle = "rgba(128,128,128,.35)"; g.beginPath(); g.arc(16, 16, 11, 0, 7); g.stroke();
      g.strokeStyle = "#6366f1"; g.beginPath(); g.arc(16, 16, 11, i * 0.5, i * 0.5 + 4.2); g.stroke();
      link.href = c.toDataURL();
      document.title = FRAMES[i % 4] + " " + base;
      i++;
    };
    tick();
    const spin = setInterval(tick, 100);
    const safety = setTimeout(() => setBusy(false), 15000); // a cancelled navigation must not leave the spinner stuck
    return () => {
      clearInterval(spin); clearTimeout(safety);
      links.forEach((l, k) => { l.href = saved[k]; });
      if (!links.length) link.remove();
      document.title = document.title.replace(TITLE_SPIN, "");
    };
  }, [busy]);
  return busy ? <div role="progressbar" aria-label="Loading page" className="fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-primary/20"><div className="nav-bar h-full w-1/3 bg-primary" /></div> : null;
}
