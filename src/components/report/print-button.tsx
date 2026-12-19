"use client";
import { Download } from "lucide-react";

export function PrintButton() {
  return <button onClick={() => window.print()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground print:hidden"><Download className="size-4" /> Download PDF</button>;
}
