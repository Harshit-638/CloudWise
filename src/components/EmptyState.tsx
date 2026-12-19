import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "./Icons";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  note?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  note,
}: EmptyStateProps) {
  return (
    <section className="card-surface flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <div className="inline-flex size-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
        {icon}
      </div>
      <h2 className="mt-4 text-lg font-bold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-foreground-muted">
        {description}
      </p>
      {note ? (
        <p className="mt-3 rounded-lg bg-surface-muted px-3 py-1.5 text-xs text-foreground-muted">
          {note}
        </p>
      ) : null}
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          <span>{actionLabel}</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      ) : null}
    </section>
  );
}
