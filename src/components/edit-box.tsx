/** Click-to-expand inline edit form; native <details>, so no client JS. */
export function EditBox({ children, label = "Edit" }: { children: React.ReactNode; label?: string }) {
  return (
    <details className="group text-sm">
      <summary className="inline-flex h-7 cursor-pointer list-none items-center rounded-md border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground group-open:border-primary/50 group-open:text-foreground [&::-webkit-details-marker]:hidden">{label}</summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}
