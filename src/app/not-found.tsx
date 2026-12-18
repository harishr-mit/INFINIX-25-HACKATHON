import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-24 text-center">
      <div className="text-5xl font-semibold text-primary">404</div>
      <h1 className="text-xl font-semibold">We can&apos;t find that page</h1>
      <p className="text-sm text-muted-foreground">The link may be old, or the item was deleted. Nothing is wrong with your account.</p>
      <Link href="/dashboard" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85">Back to dashboard</Link>
    </div>
  );
}
