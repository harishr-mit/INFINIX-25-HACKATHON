"use client";
import { useState } from "react";
import { Check, Link2 } from "lucide-react";

export function CopyLink() {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={async () => { await navigator.clipboard.writeText(location.href); setOk(true); setTimeout(() => setOk(false), 1800); }}
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-sm transition hover:bg-white/10">
      {ok ? <Check className="size-4 text-success" /> : <Link2 className="size-4" />}{ok ? "Copied" : "Copy link"}
    </button>
  );
}
