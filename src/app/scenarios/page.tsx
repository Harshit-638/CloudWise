import { EmptyState } from "@/components/EmptyState";
import { DatabaseIcon } from "@/components/Icons";
import { PROJECT_INFO, ROADMAP_PAGES } from "@/config/cloudwise";

export default function ScenariosPage() {
  const page = ROADMAP_PAGES.scenarios;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-foreground">
          {PROJECT_INFO.problemStatement}
        </span>
        <span className="rounded-full bg-amber-soft px-2.5 py-1 text-amber">
          {page.stage}
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {page.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-foreground-muted sm:text-base">
          {page.subtitle}
        </p>
      </div>

      <EmptyState
        icon={<DatabaseIcon className="size-6" />}
        title="No saved scenarios yet"
        description="Database persistence is not enabled in Step 2. Once Neon PostgreSQL is connected in a later step, your saved cost estimates and comparisons will appear here."
        note={`Planned checkpoint: ${page.commitCheckpoint}`}
        actionLabel="Back to Dashboard"
        actionHref="/"
      />

      <section className="card-surface rounded-2xl border border-border-subtle bg-surface p-6">
        <h2 className="text-sm font-semibold text-foreground">
          What will ship on this page
        </h2>
        <ul className="mt-3 space-y-2">
          {page.plannedCapabilities.map((cap) => (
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
      </section>
    </div>
  );
}
