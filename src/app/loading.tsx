export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted/70" />
      {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-muted/50" />)}
    </div>
  );
}
