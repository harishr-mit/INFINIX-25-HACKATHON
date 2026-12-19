import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Brand-gradient text span for headlines. */
export function GradientText({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={`text-gradient ${className ?? ""}`}>{children}</span>;
}

/** Consistent page container: one max-width everywhere + title/subtitle/actions. width: "default" (72rem) | "narrow" (48rem) | "wide" (88rem). */
export function PageShell({ title, subtitle, actions, width = "default", children, className }: {
  title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; width?: "narrow" | "default" | "wide"; children: ReactNode; className?: string;
}) {
  const w = { narrow: "max-w-3xl", default: "max-w-6xl", wide: "max-w-[88rem]" }[width];
  return (
    <div className={`page-shell mx-auto w-full space-y-6 ${w} ${className ?? ""}`}>
      {(title || actions) && (
        <header className="fade-up flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            {title && <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>}
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </div>
  );
}

/** Section heading inside a page: title, optional description, optional right-side action. */
export function SectionHeader({ title, description, action, icon: Icon, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-3 ${className ?? ""}`}>
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">{Icon && <Icon className="size-4.5 text-primary" />}{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** 12-col responsive bento grid; children are BentoCards (use `span` to size). */
export function BentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-1 gap-4 sm:grid-cols-6 lg:grid-cols-12 ${className ?? ""}`}>{children}</div>;
}

const SPAN: Record<number, string> = { 3: "lg:col-span-3 sm:col-span-3", 4: "lg:col-span-4 sm:col-span-3", 5: "lg:col-span-5 sm:col-span-6", 6: "lg:col-span-6 sm:col-span-6", 7: "lg:col-span-7 sm:col-span-6", 8: "lg:col-span-8 sm:col-span-6", 12: "lg:col-span-12 sm:col-span-6" };

/** Glass tile for BentoGrid. span = desktop columns of 12 (3,4,5,6,7,8,12). title/icon optional header. */
export function BentoCard({ span = 4, title, icon: Icon, action, children, className }: { span?: 3 | 4 | 5 | 6 | 7 | 8 | 12; title?: ReactNode; icon?: LucideIcon; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`glass lift fade-up p-4 sm:p-5 ${SPAN[span]} ${className ?? ""}`}>
      {title && <div className="mb-3 flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">{Icon && <Icon className="size-4 text-primary" />}{title}</h3>{action}</div>}
      {children}
    </section>
  );
}

/** Friendly empty state: icon, title, hint, optional CTA node. */
export function EmptyState({ icon: Icon, title, hint, action, className }: { icon?: LucideIcon; title: string; hint?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={`grid place-items-center gap-2 rounded-xl border border-dashed border-white/15 px-6 py-10 text-center ${className ?? ""}`}>
      {Icon && <div className="grid size-11 place-items-center rounded-full bg-primary/15 text-primary"><Icon className="size-5" /></div>}
      <div className="font-medium">{title}</div>
      {hint && <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
