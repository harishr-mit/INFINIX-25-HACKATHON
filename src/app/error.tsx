"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-24 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">This is on our side, not yours. Try again, and if it keeps happening, go back to the dashboard.</p>
      <div className="flex justify-center gap-2">
        <button onClick={reset} className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85">Try again</button>
        <a href="/dashboard" className="inline-flex h-10 items-center rounded-lg border px-4 text-sm hover:bg-muted">Dashboard</a>
      </div>
    </div>
  );
}
