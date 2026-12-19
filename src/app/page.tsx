import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/EmptyState";
import {
  ActivityIcon,
  ArrowRightIcon,
  CalculatorIcon,
  CloudIcon,
  DatabaseIcon,
  GlobeIcon,
  LayersIcon,
  ServerIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/Icons";
import { SectionHeader } from "@/components/SectionHeader";
import { MetricStrip } from "@/components/ui/MetricStrip";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  DEPLOYMENT_MODELS,
  OFFICIAL_PARAM_CARDS,
  PROJECT_INFO,
  SERVICE_MODELS,
  type DeploymentModelInfo,
  type ServiceModelInfo,
} from "@/config/cloudwise";
import { isDatabaseConfigured } from "@/lib/db";
import { listScenarios, type SavedScenarioRecord } from "@/lib/scenarios";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function getServiceIcon(id: ServiceModelInfo["id"]) {
  switch (id) {
    case "iaas":
      return ServerIcon;
    case "paas":
      return LayersIcon;
    case "saas":
      return CloudIcon;
  }
}

function getDeploymentIcon(id: DeploymentModelInfo["id"]) {
  switch (id) {
    case "public":
      return GlobeIcon;
    case "private":
      return ShieldIcon;
    case "hybrid":
      return LayersIcon;
    case "community":
      return UsersIcon;
  }
}

function ResponsibilityBar({
  customerCount,
  providerCount,
}: {
  customerCount: number;
  providerCount: number;
}) {
  const total = customerCount + providerCount;
  const customerPercent = Math.round((customerCount / total) * 100);
  const providerPercent = 100 - customerPercent;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs text-foreground-muted">
        <span>Customer ({customerPercent}%)</span>
        <span>Provider ({providerPercent}%)</span>
      </div>
      <div
        className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-border-subtle"
        role="img"
        aria-label={`${customerPercent}% customer managed, ${providerPercent}% provider managed`}
      >
        {customerPercent > 0 ? (
          <div
            className="h-full bg-accent"
            style={{ width: `${customerPercent}%` }}
          />
        ) : null}
        {providerPercent > 0 ? (
          <div
            className="h-full bg-teal/75"
            style={{ width: `${providerPercent}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}

const QUICK_ACTIONS = [
  {
    id: "estimate",
    title: "Create cost estimate",
    description:
      "Enter workload specs, compare all five models over 720 hours, and inspect recommendations.",
    href: "/advisor",
    cta: "Open Cost Advisor",
    Icon: CalculatorIcon,
  },
  {
    id: "simulator",
    title: "Simulate 24-hour elasticity",
    description:
      "Compare fixed peak provisioning vs. dynamic scaling with the 1-hour scale-up delay.",
    href: "/simulator",
    cta: "Open Simulator",
    Icon: ActivityIcon,
  },
  {
    id: "scenarios",
    title: "Inspect saved scenarios",
    description:
      "Browse persisted Neon PostgreSQL runs, compare two workloads side by side, or share reports.",
    href: "/scenarios",
    cta: "View Saved Scenarios",
    Icon: DatabaseIcon,
  },
] as const;

async function RecentScenariosBlock() {
  await connection();
  const configured = isDatabaseConfigured();
  if (!configured) {
    return (
      <EmptyState
        icon={<DatabaseIcon className="size-5" />}
        title="Database persistence not configured"
        description="Configure DATABASE_URL to save and list recent cloud cost scenarios."
        actionLabel="Create cost estimate"
        actionHref="/advisor"
        headingAs="h3"
      />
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
        Unable to reach Neon PostgreSQL right now. Open{" "}
        <Link href="/scenarios" className="font-medium text-accent underline">
          Saved Scenarios
        </Link>{" "}
        to retry.
      </div>
    );
  }

  if (recent.length === 0) {
    return (
      <EmptyState
        icon={<DatabaseIcon className="size-5" />}
        title="No saved scenarios yet"
        description="Run a workload calculation in Cost Advisor and save it to Neon PostgreSQL to view recent runs here."
        actionLabel="Open Cost Advisor"
        actionHref="/advisor"
        headingAs="h3"
      />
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
  const paramMetrics = OFFICIAL_PARAM_CARDS.map((p) => ({
    id: p.id,
    label: p.label,
    value: p.value,
    detail: p.detail,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        section="Dashboard"
        title={PROJECT_INFO.title}
        description={PROJECT_INFO.shortDescription}
        actions={
          <>
            <Link
              href="/advisor"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <CalculatorIcon className="size-4" />
              <span>Create cost estimate</span>
            </Link>
            <Link
              href="/simulator"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              <ActivityIcon className="size-4" />
              <span>Open elasticity simulator</span>
            </Link>
          </>
        }
      />

      {/* Official Course Parameters */}
      <section aria-labelledby="parameters-heading">
        <SectionHeader
          id="parameters-heading"
          title="Official simulation parameters"
          description="Shared Problem 2 baselines configured in src/config/cloudwise.ts."
          action={
            <a
              href="/health"
              className="font-mono text-xs font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:text-accent-hover"
            >
              View /health JSON
            </a>
          }
        />
        <MetricStrip
          items={paramMetrics}
          ariaLabel="Official CloudWise parameters"
        />
      </section>

      {/* Quick Actions */}
      <section aria-labelledby="quick-actions-heading">
        <SectionHeader
          id="quick-actions-heading"
          title="Workflows"
          description="Jump directly into cost analysis, elasticity modelling, or saved comparisons."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.Icon;
            return (
              <Link
                key={action.id}
                href={action.href}
                className="group block rounded-xl"
              >
                <article className="card-surface flex h-full flex-col rounded-xl border border-border-subtle bg-surface p-5 transition-colors group-hover:border-accent">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-accent">
                      <Icon className="size-4" />
                    </span>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-accent">
                      {action.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 flex-1 text-xs leading-5 text-foreground-secondary">
                    {action.description}
                  </p>
                  <p className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                    <span>{action.cta}</span>
                    <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </article>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Saved Scenarios (Real Neon DB Data) */}
      <section aria-labelledby="recent-scenarios-heading">
        <SectionHeader
          id="recent-scenarios-heading"
          title="Recent saved scenarios"
          description="Live scenarios stored in Neon PostgreSQL."
          action={
            <Link
              href="/scenarios"
              className="text-xs font-medium text-accent hover:text-accent-hover"
            >
              View all scenarios
            </Link>
          }
        />
        <Suspense
          fallback={
            <div className="card-surface rounded-xl border border-border-subtle bg-surface px-5 py-4 text-xs text-foreground-muted">
              Loading recent scenarios...
            </div>
          }
        >
          <RecentScenariosBlock />
        </Suspense>
      </section>

      {/* Cloud Service Models */}
      <section aria-labelledby="service-models-heading">
        <SectionHeader
          id="service-models-heading"
          title="Cloud service models"
          description="Operational responsibility split and cost structure across IaaS, PaaS, and SaaS."
        />

        <div className="grid gap-4 lg:grid-cols-3">
          {SERVICE_MODELS.map((model) => {
            const Icon = getServiceIcon(model.id);
            const customerCount =
              model.id === "saas" ? 0 : model.managedByCustomer.length;
            const providerCount =
              model.id === "saas" ? 9 : model.managedByProvider.length;

            return (
              <article
                key={model.id}
                className="card-surface flex flex-col rounded-xl border border-border-subtle bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone="accent">{model.acronym}</StatusBadge>
                      <span className="text-xs text-foreground-muted">
                        {model.managementSplit}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-foreground">
                      {model.name}
                    </h3>
                  </div>
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-foreground-secondary">
                    <Icon className="size-4" />
                  </span>
                </div>

                <p className="mt-2.5 flex-1 text-xs leading-5 text-foreground-secondary">
                  {model.summary}
                </p>

                <div className="mt-4">
                  <ResponsibilityBar
                    customerCount={customerCount}
                    providerCount={providerCount}
                  />
                </div>

                <dl className="mt-4 space-y-2 border-t border-border-subtle pt-3 text-xs">
                  <div>
                    <dt className="font-medium text-foreground">Best for</dt>
                    <dd className="text-foreground-secondary">{model.bestFor}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground">Cost profile</dt>
                    <dd className="text-foreground-secondary">
                      {model.costProfile}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      {/* Cloud Deployment Models */}
      <section aria-labelledby="deployment-models-heading">
        <SectionHeader
          id="deployment-models-heading"
          title="Cloud deployment models"
          description="Ownership, control posture, and cost structure across all four deployment topologies."
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {DEPLOYMENT_MODELS.map((model) => {
            const Icon = getDeploymentIcon(model.id);

            return (
              <article
                key={model.id}
                className="card-surface flex flex-col rounded-xl border border-border-subtle bg-surface p-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-accent">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">
                      {model.name}
                    </h3>
                    <p className="truncate text-xs text-foreground-muted">
                      {model.ownership}
                    </p>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-xs leading-5 text-foreground-secondary">
                  {model.summary}
                </p>

                <dl className="mt-3.5 space-y-1.5 border-t border-border-subtle pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-foreground-muted">Control</dt>
                    <dd className="text-right font-medium text-foreground">
                      {model.controlLevel.split(" (")[0]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-foreground-muted">Cost model</dt>
                    <dd className="text-right text-foreground-secondary">
                      {model.costModel}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
