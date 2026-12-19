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
  headingAs?: "h2" | "h3";
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  note,
  headingAs = "h2",
}: EmptyStateProps) {
  const Heading = headingAs;
  return (
    <section className="card-surface flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center">
      <div className="inline-flex size-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-foreground-secondary">
        {icon}
      </div>
      <Heading className="mt-3.5 text-base font-semibold tracking-tight text-foreground">
        {title}
      </Heading>
      <p className="mt-1.5 max-w-md text-sm leading-6 text-foreground-secondary">
        {description}
      </p>
      {note ? (
        <p className="mt-3 rounded-md border border-border-subtle bg-surface-muted px-3 py-1 text-xs text-foreground-muted">
          {note}
        </p>
      ) : null}
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          <span>{actionLabel}</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      ) : null}
    </section>
  );
}
