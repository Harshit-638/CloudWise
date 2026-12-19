import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ActivityIcon,
  ArrowRightIcon,
  CalculatorIcon,
  DatabaseIcon,
  LayersIcon,
} from "@/components/Icons";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { OFFICIAL_PARAM_CARDS } from "@/config/cloudwise";
import { isDatabaseConfigured } from "@/lib/db";
import { SAMPLE_SCENARIOS } from "@/lib/sample-scenarios";
import { listScenarios, type SavedScenarioRecord } from "@/lib/scenarios";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

const WORKFLOWS = [
  {
    id: "advisor",
    title: "Cost Advisor",
    description: "Compare cloud costs across five hosting models.",
    href: "/advisor",
    Icon: CalculatorIcon,
  },
  {
    id: "simulator",
    title: "Elasticity Simulator",
    description: "See how your infrastructure scales hour by hour.",
    href: "/simulator",
    Icon: ActivityIcon,
  },
  {
    id: "compare",
    title: "Compare Scenarios",
    description: "Spot cost and capacity differences side by side.",
    href: "/scenarios",
    Icon: LayersIcon,
  },
  {
    id: "saved",
    title: "Saved Estimates",
    description: "Open, share, and export saved PDF reports.",
    href: "/scenarios",
    Icon: DatabaseIcon,
  },
] as const;

async function RecentScenariosBlock() {
  await connection();
  const configured = isDatabaseConfigured();
  if (!configured) {
    return (
      <div className="card-surface rounded-xl border border-border-subtle bg-surface px-5 py-4 text-sm text-foreground-secondary">
        Saved estimate persistence is not connected yet. Explore the{" "}
        <Link href="/scenarios" className="font-medium text-accent underline">
          sample baselines
        </Link>{" "}
        or create an estimate in Cost Advisor.
      </div>
    );
  }

  let recent: SavedScenarioRecord[] = [];
  let loadFailed = false;
  try {
    recent = await listScenarios(3);
  } catch {
    loadFailed = true;
  }

  if (loadFailed) {
    return (
      <div className="card-surface rounded-xl border border-border-subtle bg-surface px-5 py-4 text-sm text-foreground-secondary">
        Unable to load your saved estimates right now. Open{" "}
        <Link href="/scenarios" className="font-medium text-accent underline">
          Saved Scenarios
        </Link>{" "}
        to retry.
      </div>
    );
  }

  if (recent.length === 0) {
    return (
      <div className="card-surface flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">
            No saved estimates yet
          </p>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Save an estimate from Cost Advisor to access and share it here.
          </p>
        </div>
        <Link
          href="/scenarios"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-hover"
        >
          <span>View saved estimates</span>
          <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="card-surface overflow-hidden rounded-xl border border-border-subtle bg-surface">
      <ul className="divide-y divide-border-subtle">
        {recent.map((item) => (
          <li key={item.id}>
            <Link
              href={`/scenario/${item.id}`}
              className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {item.workloadName}
                </p>
                <p className="mt-0.5 text-xs text-foreground-muted">
                  {item.recommendedServiceModel} ·{" "}
                  {item.recommendedDeploymentModel} ·{" "}
                  {item.users.toLocaleString("en-IN")} users
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-sm font-medium tabular-nums text-foreground">
                  {formatInr(item.estimatedMonthlyTotalInr)}/mo
                </span>
                <ArrowRightIcon className="size-4 text-foreground-muted" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  const dashboardSamples = SAMPLE_SCENARIOS.slice(0, 2);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <header className="border-b border-border-subtle pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Cloud costs, under control.
            </h1>
            <p className="text-sm leading-6 text-foreground-secondary sm:text-base">
              Estimate, compare and optimize your cloud infrastructure.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href="/advisor"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <CalculatorIcon className="size-4" />
              <span>Create cost estimate</span>
            </Link>
            <Link
              href="/simulator"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              <ActivityIcon className="size-4" />
              <span>Open simulator</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Default Assumptions */}
      <section aria-labelledby="assumptions-heading" className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="assumptions-heading"
            className="text-sm font-semibold text-foreground"
          >
            Default assumptions
          </h2>
          <Link
            href="/how-we-decide"
            className="text-xs font-medium text-accent hover:text-accent-hover"
          >
            See pricing &amp; rules
          </Link>
        </div>

        <div className="card-surface grid grid-cols-2 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {OFFICIAL_PARAM_CARDS.map((item) => (
            <div
              key={item.id}
              className="flex items-baseline justify-between gap-2 px-4 py-3 sm:flex-col sm:items-start sm:gap-0.5"
            >
              <span className="text-xs text-foreground-muted">
                {item.label}
              </span>
              <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Workflow Cards */}
      <section aria-labelledby="workflows-heading">
        <SectionHeader id="workflows-heading" title="Workflows" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOWS.map((workflow) => {
            const Icon = workflow.Icon;
            return (
              <Link
                key={workflow.id}
                href={workflow.href}
                className="group block rounded-xl"
              >
                <article className="card-surface flex h-full flex-col rounded-xl border border-border-subtle bg-surface p-4.5 transition-colors group-hover:border-accent">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-accent">
                        <Icon className="size-4" />
                      </span>
                      <h3 className="text-sm font-semibold text-foreground group-hover:text-accent">
                        {workflow.title}
                      </h3>
                    </div>
                    <ArrowRightIcon className="size-4 shrink-0 text-foreground-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-foreground-secondary">
                    {workflow.description}
                  </p>
                </article>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Sample Scenarios (Read-Only Synthetic Baselines) */}
      <section aria-labelledby="sample-scenarios-heading">
        <SectionHeader
          id="sample-scenarios-heading"
          title="Sample scenarios"
          description="Read-only baselines — separate from your saved estimates."
          action={
            <Link
              href="/scenarios"
              className="text-xs font-medium text-accent hover:text-accent-hover"
            >
              Compare samples
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-2">
          {dashboardSamples.map((sample) => (
            <Link
              key={sample.id}
              href={`/scenario/${sample.id}`}
              className="group block rounded-xl"
            >
              <article className="card-surface flex h-full flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 transition-colors group-hover:border-accent">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone="neutral">Sample</StatusBadge>
                      <span className="text-xs text-foreground-muted">
                        {sample.recommendedDeploymentModel}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-foreground group-hover:text-accent">
                      {sample.workloadName.replace(" (Sample)", "")}
                    </h3>
                    <p className="mt-0.5 text-xs text-foreground-secondary">
                      {sample.subtitle}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                      {formatInr(sample.estimatedMonthlyTotalInr)}
                    </p>
                    <p className="text-[11px] text-foreground-muted">/month</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs">
                  <span className="text-foreground-secondary">
                    Recommended:{" "}
                    <strong className="font-medium text-foreground">
                      {sample.recommendedServiceModel}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-accent">
                    <span>Open report</span>
                    <ArrowRightIcon className="size-3.5" />
                  </span>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </section>

      {/* Saved User Scenarios */}
      <section aria-labelledby="recent-scenarios-heading">
        <SectionHeader
          id="recent-scenarios-heading"
          title="Saved estimates"
          action={
            <Link
              href="/scenarios"
              className="text-xs font-medium text-accent hover:text-accent-hover"
            >
              Manage all
            </Link>
          }
        />
        <Suspense
          fallback={
            <div className="card-surface rounded-xl border border-border-subtle bg-surface px-5 py-4 text-xs text-foreground-muted">
              Loading saved estimates...
            </div>
          }
        >
          <RecentScenariosBlock />
        </Suspense>
      </section>
    </div>
  );
}
