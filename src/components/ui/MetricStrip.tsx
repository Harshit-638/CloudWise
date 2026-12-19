export interface MetricStripItem {
  id: string;
  label: string;
  value: string;
  detail?: string;
  tone?: "default" | "accent" | "success" | "warning" | "danger";
}

function getToneClass(tone: MetricStripItem["tone"]): string {
  switch (tone) {
    case "accent":
      return "text-accent";
    case "success":
      return "text-success";
    case "warning":
      return "text-amber";
    case "danger":
      return "text-error";
    default:
      return "text-foreground";
  }
}

export function MetricStrip({
  items,
  ariaLabel,
}: {
  items: readonly MetricStripItem[];
  ariaLabel?: string;
}) {
  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className="card-surface grid grid-cols-1 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="flex flex-col justify-between px-5 py-4 sm:border-b sm:border-border-subtle xl:border-b-0"
        >
          <p className="text-xs font-medium text-foreground-muted">
            {item.label}
          </p>
          <p
            className={`mt-1.5 font-mono text-2xl font-medium tracking-tight tabular-nums ${getToneClass(
              item.tone
            )}`}
          >
            {item.value}
          </p>
          {item.detail ? (
            <p className="mt-1 text-xs leading-5 text-foreground-muted">
              {item.detail}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
