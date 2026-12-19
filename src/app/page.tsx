import Link from "next/link";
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
import {
  DEPLOYMENT_MODELS,
  OFFICIAL_PARAM_CARDS,
  PROJECT_INFO,
  SERVICE_MODELS,
  type DeploymentModelInfo,
  type ServiceModelInfo,
} from "@/config/cloudwise";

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
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-foreground-muted">
        <span>You manage ({customerPercent}%)</span>
        <span>Provider ({providerPercent}%)</span>
      </div>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full border border-border-subtle bg-surface-muted"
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
    title: "Create Cost Estimate",
    description:
      "Configure workload specs and preview how IaaS, PaaS, and SaaS compare across a 720-hour billing month.",
    href: "/advisor",
    cta: "Go to Cost Advisor",
    badge: "Estimate & Recommend",
    Icon: CalculatorIcon,
  },
  {
    id: "simulator",
    title: "Open Elasticity Simulator",
    description:
      "Explore 24-hour demand scaling with the 70% target utilisation rule, 1-instance floor, and 1-hour scale-up lag.",
    href: "/simulator",
    cta: "Go to Simulator",
    badge: "24h Scaling Lag",
    Icon: ActivityIcon,
  },
  {
    id: "scenarios",
    title: "View Saved Scenarios",
    description:
      "Review persisted workload runs and compare configurations once Neon PostgreSQL storage is connected.",
    href: "/scenarios",
    cta: "Open Saved Scenarios",
    badge: "Neon PostgreSQL",
    Icon: DatabaseIcon,
  },
] as const;

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Hero Overview */}
      <section className="card-surface rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-accent">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-accent"
            />
            {PROJECT_INFO.problemStatement}
          </span>
          <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-foreground">
            {PROJECT_INFO.stage}
          </span>
          <span className="rounded-full border border-border-subtle px-3 py-1 font-mono text-foreground-muted">
            {PROJECT_INFO.subjectCode}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {PROJECT_INFO.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          {PROJECT_INFO.shortDescription}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/advisor"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <CalculatorIcon className="size-4" />
            <span>Create Cost Estimate</span>
            <ArrowRightIcon className="size-4" />
          </Link>
          <Link
            href="/simulator"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
          >
            <ActivityIcon className="size-4" />
            <span>Open Elasticity Simulator</span>
          </Link>
        </div>

        <div className="mt-6 border-t border-border-subtle pt-4 text-xs text-foreground-muted">
          Developed by{" "}
          <span className="font-semibold text-foreground">
            {PROJECT_INFO.student}
          </span>{" "}
          · Roll Number{" "}
          <span className="font-mono font-medium text-foreground">
            {PROJECT_INFO.rollNumber}
          </span>{" "}
          · {PROJECT_INFO.subject}
        </div>
      </section>

      {/* Official Course Parameters */}
      <section aria-labelledby="parameters-heading">
        <SectionHeader
          id="parameters-heading"
          title="Official Simulation Parameters"
          description="Single source of truth stored in src/config/cloudwise.ts and shared across every module."
          action={
            <Link
              href="/health"
              className="font-mono text-xs font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
            >
              View live /health JSON
            </Link>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {OFFICIAL_PARAM_CARDS.map((param) => (
            <article
              key={param.id}
              className="card-surface rounded-xl border border-border-subtle bg-surface p-5"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                {param.label}
              </h3>
              <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-foreground">
                {param.value}
              </p>
              <p className="mt-2 text-xs leading-5 text-foreground-muted">
                {param.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-labelledby="quick-actions-heading">
        <SectionHeader
          id="quick-actions-heading"
          title="Quick Actions"
          description="Navigate directly to CloudWise workflows—each destination clearly indicates its implementation stage."
        />

        <div className="grid gap-4 md:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.Icon;
            return (
              <Link
                key={action.id}
                href={action.href}
                className="group block rounded-2xl"
              >
                <article className="card-surface flex h-full flex-col rounded-2xl border border-border-subtle bg-surface p-6 transition-colors group-hover:border-accent">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <Icon className="size-5" />
                    </span>
                    <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-muted">
                      {action.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-foreground group-hover:text-accent">
                    {action.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-foreground-muted">
                    {action.description}
                  </p>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                    <span>{action.cta}</span>
                    <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </article>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Cloud Service Models */}
      <section aria-labelledby="service-models-heading">
        <SectionHeader
          id="service-models-heading"
          title="Cloud Service Models"
          description="Compare how infrastructure and software responsibilities shift between your team and the provider."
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
                className="card-surface card-container flex flex-col rounded-2xl border border-border-subtle bg-surface p-6"
              >
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-md bg-accent-soft px-2 py-0.5 font-mono text-xs font-bold text-accent">
                      {model.acronym}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-foreground">
                      {model.name}
                    </h3>
                    <p className="text-xs text-foreground-muted">
                      {model.tagline}
                    </p>
                  </div>
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-foreground">
                    <Icon className="size-4" />
                  </span>
                </header>

                <div className="mt-4 flex flex-1 flex-col gap-4">
                  <p className="text-sm leading-6 text-foreground-muted">
                    {model.summary}
                  </p>

                  <ResponsibilityBar
                    customerCount={customerCount}
                    providerCount={providerCount}
                  />

                  <dl className="space-y-2 border-t border-border-subtle pt-3 text-xs">
                    <div>
                      <dt className="font-semibold text-foreground">
                        Best suited for
                      </dt>
                      <dd className="mt-0.5 leading-5 text-foreground-muted">
                        {model.bestFor}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-foreground">
                        Cost profile
                      </dt>
                      <dd className="mt-0.5 leading-5 text-foreground-muted">
                        {model.costProfile}
                      </dd>
                    </div>
                  </dl>
                </div>

                <footer className="mt-4 border-t border-border-subtle pt-3 text-[11px] font-medium text-foreground-muted">
                  Responsibility split:{" "}
                  <span className="text-foreground">
                    {model.managementSplit}
                  </span>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* Cloud Deployment Models */}
      <section aria-labelledby="deployment-models-heading">
        <SectionHeader
          id="deployment-models-heading"
          title="Cloud Deployment Models"
          description="Understand ownership, governance control, and cost trade-offs across all four deployment models."
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {DEPLOYMENT_MODELS.map((model) => {
            const Icon = getDeploymentIcon(model.id);

            return (
              <article
                key={model.id}
                className="card-surface flex flex-col rounded-2xl border border-border-subtle bg-surface p-5"
              >
                <header className="flex items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-accent">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-foreground">
                      {model.name}
                    </h3>
                    <p className="truncate text-[11px] text-foreground-muted">
                      {model.ownership}
                    </p>
                  </div>
                </header>

                <p className="mt-3 flex-1 text-xs leading-5 text-foreground-muted">
                  {model.summary}
                </p>

                <dl className="mt-4 space-y-2 border-t border-border-subtle pt-3 text-xs">
                  <div>
                    <dt className="font-semibold text-foreground">Control</dt>
                    <dd className="text-foreground-muted">
                      {model.controlLevel}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">
                      Cost model
                    </dt>
                    <dd className="text-foreground-muted">{model.costModel}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Ideal for</dt>
                    <dd className="text-foreground-muted">{model.idealFor}</dd>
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
