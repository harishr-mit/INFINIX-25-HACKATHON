/** Click-to-expand inline edit form; native <details>, so no client JS. */
export function EditBox({ children }: { children: React.ReactNode }) {
  return (
    <details className="text-sm">
      <summary className="inline cursor-pointer text-xs text-muted-foreground underline hover:text-foreground">Edit</summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}
