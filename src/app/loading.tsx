export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading CloudWise view"
      className="space-y-6"
    >
      <div className="card-surface animate-pulse rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
        <div className="h-5 w-40 rounded-full bg-surface-muted" />
        <div className="mt-4 h-9 w-3/4 max-w-lg rounded-lg bg-surface-muted" />
        <div className="mt-3 h-4 w-full max-w-2xl rounded bg-surface-muted" />
        <div className="mt-6 flex gap-3">
          <div className="h-10 w-44 rounded-lg bg-surface-muted" />
          <div className="h-10 w-48 rounded-lg bg-surface-muted" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="card-surface animate-pulse rounded-xl border border-border-subtle bg-surface p-5"
          >
            <div className="h-3 w-24 rounded bg-surface-muted" />
            <div className="mt-3 h-8 w-20 rounded bg-surface-muted" />
            <div className="mt-2 h-3 w-full rounded bg-surface-muted" />
          </div>
        ))}
      </div>

      <span className="sr-only">Loading content, please wait…</span>
    </div>
  );
}
