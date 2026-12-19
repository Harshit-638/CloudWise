export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading CloudWise view"
      className="space-y-6"
    >
      <div className="border-b border-border-subtle pb-5">
        <div className="h-3.5 w-32 rounded bg-border-subtle" />
        <div className="mt-2.5 h-7 w-72 max-w-full rounded bg-border-subtle" />
        <div className="mt-2 h-4 w-full max-w-xl rounded bg-surface-muted" />
      </div>

      <div className="card-surface grid grid-cols-1 divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="space-y-2 px-5 py-4">
            <div className="h-3 w-24 rounded bg-surface-muted" />
            <div className="h-7 w-16 rounded bg-border-subtle" />
            <div className="h-3 w-36 rounded bg-surface-muted" />
          </div>
        ))}
      </div>

      <div className="card-surface h-48 rounded-xl border border-border-subtle bg-surface" />

      <span className="sr-only">Loading content, please wait</span>
    </div>
  );
}
