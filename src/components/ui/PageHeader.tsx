import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon } from "@/components/Icons";

interface PageHeaderProps {
  section: string;
  title: string;
  description: string;
  actions?: ReactNode;
  meta?: ReactNode;
  hideOnPrint?: boolean;
}

export function PageHeader({
  section,
  title,
  description,
  actions,
  meta,
  hideOnPrint = false,
}: PageHeaderProps) {
  return (
    <header
      className={`border-b border-border-subtle pb-5${hideOnPrint ? " no-print" : ""}`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-foreground-muted"
          >
            <Link href="/" className="hover:text-foreground">
              CloudWise
            </Link>
            <ChevronRightIcon className="size-3.5 shrink-0 text-foreground-muted" />
            <span className="font-medium text-foreground-secondary">
              {section}
            </span>
          </nav>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-[1.2]">
            {title}
          </h1>

          <p className="max-w-2xl text-sm leading-6 text-foreground-secondary">
            {description}
          </p>

          {meta ? (
            <div className="pt-1 text-xs text-foreground-muted">{meta}</div>
          ) : null}
        </div>

        {actions ? (
          <div className="no-print flex shrink-0 flex-wrap items-center gap-2.5">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
