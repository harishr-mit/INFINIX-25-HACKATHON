export default function Loading() {
  return (
    <div className="page-shell mx-auto w-full max-w-[88rem] space-y-4" aria-busy>
      <div className="skeleton h-9 w-72" />
      <div className="skeleton h-72 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-xl" />)}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-40 rounded-xl" />)}</div>
      <div className="skeleton h-52 w-full rounded-xl" />
    </div>
  );
}
