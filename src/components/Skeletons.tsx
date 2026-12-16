export function CardGridSkeleton({
  count = 3,
  columns = "sm:grid-cols-2",
}: {
  count?: number;
  columns?: string;
}) {
  return (
    <div className={`grid gap-4 ${columns}`} aria-busy="true">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-[28px] border border-transparent bg-white shadow-card"
        />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-64 animate-pulse rounded-lg bg-sand-200" />
      <div className="h-5 w-96 max-w-full animate-pulse rounded bg-sand-200" />
      <CardGridSkeleton count={3} columns="sm:grid-cols-2 lg:grid-cols-3" />
    </div>
  );
}
