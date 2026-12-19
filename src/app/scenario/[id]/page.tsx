import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EstimateResults } from "@/components/advisor/EstimateResults";
import { WorkloadReview } from "@/components/advisor/WorkloadReview";
import { AlertCircleIcon, ArrowRightIcon } from "@/components/Icons";
import { PROJECT_INFO } from "@/config/cloudwise";
import { isDatabaseConfigured } from "@/lib/db";
import { getScenarioById, isValidScenarioId } from "@/lib/scenarios";

export const metadata: Metadata = {
  title: `Shared Scenario — ${PROJECT_INFO.name}`,
  description: "Shareable CloudWise scenario report and cost comparison.",
};

async function ScenarioDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  if (!isValidScenarioId(id)) {
    return (
      <section className="card-surface rounded-2xl border border-error/40 bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-error" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          Invalid Scenario ID
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">
          The scenario identifier <code className="font-mono">{id}</code> is
          not a valid UUID.
        </p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
        >
          <span>View Saved Scenarios</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  if (!isDatabaseConfigured()) {
    return (
      <section className="card-surface rounded-2xl border border-amber/40 bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-amber" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          Database Not Configured
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">
          Shared scenario lookup requires{" "}
          <code className="font-mono">DATABASE_URL</code> (Neon PostgreSQL) to
          be configured in the environment.
        </p>
        <Link
          href="/advisor"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
        >
          <span>Open Cost Advisor</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  let scenario = null;
  let dbError: string | null = null;
  try {
    scenario = await getScenarioById(id);
  } catch (error) {
    dbError =
      error instanceof Error
        ? error.message
        : "Database connection failed while fetching this scenario.";
  }

  if (dbError) {
    return (
      <section className="card-surface rounded-2xl border border-error/40 bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-error" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          Unable to Connect to Database
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">{dbError}</p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
        >
          <span>Back to Saved Scenarios</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  if (!scenario) {
    return (
      <section className="card-surface rounded-2xl border border-border bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-foreground-muted" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          Scenario Not Found
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">
          No saved scenario exists with ID{" "}
          <code className="font-mono">{id}</code>.
        </p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
        >
          <span>Back to Saved Scenarios</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
            Shared Scenario Report
          </span>
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-foreground-muted">
            ID: {scenario.id}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {scenario.workloadName}
        </h1>
        <p className="text-xs text-foreground-muted">
          Saved on {new Date(scenario.createdAt).toLocaleString("en-IN")}
        </p>
      </header>

      <EstimateResults estimate={scenario.estimate} />
      <WorkloadReview
        workload={scenario.workload}
        templateOriginLabel="Loaded from Neon PostgreSQL"
      />
    </div>
  );
}

export default function SharedScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="card-surface animate-pulse rounded-2xl border border-border-subtle bg-surface p-8 text-sm text-foreground-muted">
          Loading saved scenario report...
        </div>
      }
    >
      <ScenarioDetailContent params={params} />
    </Suspense>
  );
}
