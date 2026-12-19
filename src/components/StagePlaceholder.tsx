import Link from "next/link";
import {
  CLOUDWISE_CONFIG,
  OFFICIAL_PARAM_CARDS,
  type StageRoadmapItem,
} from "@/config/cloudwise";
import { ArrowRightIcon } from "./Icons";

export function StagePlaceholder({ item }: { item: StageRoadmapItem }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-foreground">
          {CLOUDWISE_CONFIG.project.problemStatement}
        </span>
        <span className="rounded-full bg-amber-soft px-2.5 py-1 text-amber">
          {item.stage}
        </span>
      </div>

      <section className="card-surface rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {item.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-foreground-muted sm:text-base">
          {item.subtitle}
        </p>

        <div className="mt-6 rounded-xl border border-border-subtle bg-surface-muted p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
            Stage 1 Foundation Scope
          </p>
          <p className="mt-1.5 text-sm leading-6 text-foreground">
            This module is intentionally stubbed in Stage 1 so the project stays
            clean and incremental. No mock calculations or fake database records
            are shown here.
          </p>
          <p className="mt-2 text-xs text-foreground-muted">
            Planned commit checkpoint:{" "}
            <code className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-foreground">
              {item.commitCheckpoint}
            </code>
          </p>
        </div>

        <div className="mt-6">
          <h2 className="text-sm font-semibold text-foreground">
            Planned capabilities for this route
          </h2>
          <ul className="mt-3 space-y-2.5">
            {item.plannedCapabilities.map((cap) => (
              <li
                key={cap}
                className="flex items-start gap-2.5 text-sm leading-6 text-foreground-muted"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <span>Back to Dashboard</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="official-params-heading">
        <h2
          id="official-params-heading"
          className="mb-3 text-sm font-semibold text-foreground"
        >
          Official course parameters applied to upcoming stages
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {OFFICIAL_PARAM_CARDS.map((param) => (
            <article
              key={param.id}
              className="card-surface rounded-xl border border-border-subtle bg-surface p-4"
            >
              <p className="text-xs font-medium text-foreground-muted">
                {param.label}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground">
                {param.value}
              </p>
              <p className="mt-1 text-xs text-foreground-muted">
                {param.detail}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
