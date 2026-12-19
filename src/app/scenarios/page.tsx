import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ScenariosList } from "@/components/scenarios/ScenariosList";
import { PROJECT_INFO } from "@/config/cloudwise";
import { isDatabaseConfigured } from "@/lib/db";
import { listScenarios, type SavedScenarioRecord } from "@/lib/scenarios";

export const metadata: Metadata = {
  title: `Saved Scenarios — ${PROJECT_INFO.name}`,
  description:
    "View, compare, and share saved CloudWise scenarios persisted in Neon PostgreSQL.",
};

async function ScenariosContent() {
  await connection();
  const configured = isDatabaseConfigured();
  let scenarios: SavedScenarioRecord[] = [];
  let loadError: string | undefined;

  if (configured) {
    try {
      scenarios = await listScenarios();
    } catch (error) {
      loadError =
        error instanceof Error
          ? error.message
          : "Failed to fetch scenarios from PostgreSQL.";
    }
  }

  return (
    <ScenariosList
      initialScenarios={scenarios}
      databaseConfigured={configured}
      loadError={loadError}
    />
  );
}

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
            {PROJECT_INFO.problemStatement}
          </span>
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-foreground">
            Neon PostgreSQL Persistence
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Saved Scenarios & Side-by-Side Comparison
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          Browse cloud workload scenarios stored in Neon PostgreSQL, compare any
          two side by side, and open shareable{" "}
          <code className="font-mono text-xs">/scenario/[id]</code> reports.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="card-surface animate-pulse rounded-2xl border border-border-subtle bg-surface p-8 text-sm text-foreground-muted">
            Checking Neon PostgreSQL scenarios...
          </div>
        }
      >
        <ScenariosContent />
      </Suspense>
    </div>
  );
}
