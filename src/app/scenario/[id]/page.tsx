import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EstimateResults } from "@/components/advisor/EstimateResults";
import { WorkloadReview } from "@/components/advisor/WorkloadReview";
import { AlertCircleIcon, ArrowRightIcon } from "@/components/Icons";
import { CopyLinkButton } from "@/components/scenarios/CopyLinkButton";
import { PrintReportButton } from "@/components/scenarios/PrintReportButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PROJECT_INFO } from "@/config/cloudwise";
import { isDatabaseConfigured, sanitizeDbErrorForLog } from "@/lib/db";
import { getSampleScenarioById } from "@/lib/sample-scenarios";
import { getScenarioById, isValidScenarioId } from "@/lib/scenarios";

export const metadata: Metadata = {
  title: `Shared Scenario — ${PROJECT_INFO.name}`,
  description: "Shareable CloudWise cost estimate and architecture report.",
};

function formatSavedTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  })} IST`;
}

async function ScenarioDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  // Read-only synthetic sample reports
  const sample = getSampleScenarioById(id);
  if (sample) {
    return (
      <div className="space-y-6">
        <PageHeader
          section="Sample scenario"
          title={sample.workloadName}
          description="Read-only sample cost comparison, architecture recommendation, and 24-hour elasticity profile."
          meta={
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge tone="neutral">Sample</StatusBadge>
              <span>
                Read-only demonstration report — not saved in your estimates
              </span>
            </div>
          }
          actions={
            <>
              <CopyLinkButton
                href={`/scenario/${sample.id}`}
                label="Copy share link"
              />
              <PrintReportButton />
              <Link
                href="/scenarios"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
              >
                <span>All scenarios</span>
                <ArrowRightIcon className="size-4" />
              </Link>
            </>
          }
        />

        <EstimateResults estimate={sample.estimate} isSample />
        <WorkloadReview
          workload={sample.workload}
          templateOriginLabel="Sample baseline"
        />
      </div>
    );
  }

  if (!isValidScenarioId(id)) {
    return (
      <section className="card-surface rounded-xl border border-error/35 bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-error" />
        <h1 className="mt-3 text-lg font-semibold text-foreground">
          Invalid scenario ID
        </h1>
        <p className="mt-2 text-sm text-foreground-secondary">
          The scenario identifier <code className="font-mono">{id}</code> is
          not a valid scenario reference.
        </p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
        >
          <span>View saved scenarios</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  if (!isDatabaseConfigured()) {
    return (
      <section className="card-surface rounded-xl border border-amber/35 bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-amber" />
        <h1 className="mt-3 text-lg font-semibold text-foreground">
          Saved estimates unavailable
        </h1>
        <p className="mt-2 text-sm text-foreground-secondary">
          Database storage is not connected in this environment yet. You can
          still run cost estimates and explore sample scenarios.
        </p>
        <Link
          href="/advisor"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
        >
          <span>Create cost estimate</span>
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
    console.error(
      "Failed to fetch scenario by ID from PostgreSQL:",
      sanitizeDbErrorForLog(error)
    );
    dbError =
      "Unable to load this scenario right now. Please try again shortly.";
  }

  if (dbError) {
    return (
      <section className="card-surface rounded-xl border border-error/35 bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-error" />
        <h1 className="mt-3 text-lg font-semibold text-foreground">
          Unable to load scenario
        </h1>
        <p className="mt-2 text-sm text-foreground-secondary">{dbError}</p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
        >
          <span>Back to saved scenarios</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  if (!scenario) {
    return (
      <section className="card-surface rounded-xl border border-border-subtle bg-surface p-8 text-center">
        <AlertCircleIcon className="mx-auto size-8 text-foreground-muted" />
        <h1 className="mt-3 text-lg font-semibold text-foreground">
          Scenario not found
        </h1>
        <p className="mt-2 text-sm text-foreground-secondary">
          No saved scenario exists with ID{" "}
          <code className="font-mono">{id}</code>.
        </p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
        >
          <span>Back to saved scenarios</span>
          <ArrowRightIcon className="size-4" />
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        section="Shared scenario"
        title={scenario.workloadName}
        description="Complete 720-hour cost comparison, recommendation summary, and 24-hour elasticity profile."
        meta={
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Scenario ID:{" "}
              <code className="font-mono text-foreground">{scenario.id}</code>
            </span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>Saved {formatSavedTimestamp(scenario.createdAt)}</span>
          </div>
        }
        actions={
          <>
            <CopyLinkButton
              href={`/scenario/${scenario.id}`}
              label="Copy share link"
            />
            <PrintReportButton />
            <Link
              href="/scenarios"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              <span>All scenarios</span>
              <ArrowRightIcon className="size-4" />
            </Link>
          </>
        }
      />

      <EstimateResults estimate={scenario.estimate} />
      <WorkloadReview
        workload={scenario.workload}
        templateOriginLabel="Saved estimate"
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
        <div className="card-surface rounded-xl border border-border-subtle bg-surface p-8 text-sm text-foreground-muted">
          Loading scenario report...
        </div>
      }
    >
      <ScenarioDetailContent params={params} />
    </Suspense>
  );
}
