import Link from "next/link";
import {
  ActivityIcon,
  ArrowRightIcon,
  CalculatorIcon,
  CloudIcon,
  GlobeIcon,
  LayersIcon,
  ServerIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/Icons";
import {
  CLOUDWISE_CONFIG,
  OFFICIAL_PARAM_CARDS,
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

export default function DashboardPage() {
  const { project } = CLOUDWISE_CONFIG;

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
            {project.problemStatement}
          </span>
          <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-foreground">
            {project.stage}
          </span>
          <span className="rounded-full border border-border-subtle px-3 py-1 font-mono text-foreground-muted">
            25VA302
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {project.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          {project.shortDescription}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/advisor"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <CalculatorIcon className="size-4" />
            <span>Open Cost Advisor</span>
            <ArrowRightIcon className="size-4" />
          </Link>
          <Link
            href="/simulator"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
          >
            <ActivityIcon className="size-4" />
            <span>Explore Elasticity Simulator</span>
          </Link>
        </div>

        <div className="mt-6 border-t border-border-subtle pt-4 text-xs text-foreground-muted">
          Built by{" "}
          <span className="font-semibold text-foreground">
            {project.student}
          </span>{" "}
          · Roll Number{" "}
          <span className="font-mono font-medium text-foreground">
            {project.rollNumber}
          </span>{" "}
          · {project.subject}
        </div>
      </section>

      {/* Official Course Parameters */}
      <section aria-labelledby="parameters-heading">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="parameters-heading"
              className="text-lg font-bold tracking-tight text-foreground"
            >
              Official Simulation Parameters
            </h2>
            <p className="text-sm text-foreground-muted">
              Standard Problem 2 constants defined in{" "}
              <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                src/config/cloudwise.ts
              </code>
              . Identical for every student.
            </p>
          </div>
          <Link
            href="/health"
            className="text-xs font-mono font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            View live /health JSON
          </Link>
        </div>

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

      {/* Quick Access */}
      <section aria-labelledby="quick-access-heading">
        <div className="mb-4">
          <h2
            id="quick-access-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            Quick Access
          </h2>
          <p className="text-sm text-foreground-muted">
            Jump directly into CloudWise’s two core advisory workflows (staged
            across upcoming milestones).
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/advisor" className="group block rounded-2xl">
            <article className="card-surface flex h-full flex-col rounded-2xl border border-border-subtle bg-surface p-6 transition-colors group-hover:border-accent">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <CalculatorIcon className="size-5" />
                </span>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-muted">
                  Stages 2–4
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-foreground group-hover:text-accent">
                Cost Estimation
              </h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-foreground-muted">
                Capture workload specs, estimate 720-hour monthly cloud spend
                across IaaS, PaaS, and SaaS, and receive an explainable service
                and deployment recommendation.
              </p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                <span>Open Cost Advisor</span>
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </article>
          </Link>

          <Link href="/simulator" className="group block rounded-2xl">
            <article className="card-surface flex h-full flex-col rounded-2xl border border-border-subtle bg-surface p-6 transition-colors group-hover:border-teal">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
                  <ActivityIcon className="size-5" />
                </span>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-muted">
                  Stage 5
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-foreground group-hover:text-teal">
                Elasticity Simulation
              </h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-foreground-muted">
                Model a 24-hour traffic curve using the official 70% target
                utilisation threshold, minimum floor of 1 instance, and 1-hour
                scale-up delay to spot capacity lag before deployment.
              </p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal">
                <span>Open Elasticity Simulator</span>
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </article>
          </Link>
        </div>
      </section>

      {/* Cloud Service Models */}
      <section aria-labelledby="service-models-heading">
        <div className="mb-4">
          <h2
            id="service-models-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            Cloud Service Models
          </h2>
          <p className="text-sm text-foreground-muted">
            How management responsibility shifts from your team to the cloud
            provider across IaaS, PaaS, and SaaS.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {CLOUDWISE_CONFIG.serviceModels.map((model) => {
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
        <div className="mb-4">
          <h2
            id="deployment-models-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            Cloud Deployment Models
          </h2>
          <p className="text-sm text-foreground-muted">
            Compare ownership, governance control, and cost structure across all
            four standard deployment options.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CLOUDWISE_CONFIG.deploymentModels.map((model) => {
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
