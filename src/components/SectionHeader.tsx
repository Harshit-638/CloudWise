import type { ReactNode } from "react";

interface SectionHeaderProps {
  id: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeader({
  id,
  title,
  description,
  action,
}: SectionHeaderProps) {
  return (
    <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2
          id={id}
          className="text-base font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-foreground-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
