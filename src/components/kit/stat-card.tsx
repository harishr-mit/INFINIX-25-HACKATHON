import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { AnimatedNumber } from "./animated-number";

/** KPI tile. value: number (animated) or any node. delta: +/- number (green/red arrow) with optional deltaLabel. spark: slot, e.g. <Sparkline/>. */
export function StatCard({ label, value, suffix, delta, deltaLabel, icon: Icon, spark, hint, className }: {
  label: string; value: number | ReactNode; suffix?: string; delta?: number; deltaLabel?: string; icon?: LucideIcon; spark?: ReactNode; hint?: string; className?: string;
}) {
  return (
    <div className={`glass lift fade-up p-4 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>{Icon && <Icon className="size-4 text-primary" />}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="text-3xl font-semibold tracking-tight">{typeof value === "number" ? <AnimatedNumber value={value} suffix={suffix} /> : <>{value}{suffix}</>}</div>
        {spark}
      </div>
      {(delta !== undefined || hint) && (
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          {delta !== undefined && (
            <span className={`inline-flex items-center font-medium ${delta >= 0 ? "text-success" : "text-destructive"}`}>
              {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}{Math.abs(delta)}{deltaLabel ? ` ${deltaLabel}` : ""}
            </span>
          )}
          {hint}
        </div>
      )}
    </div>
  );
}
