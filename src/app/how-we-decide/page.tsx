import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CloudIcon,
  GlobeIcon,
  LayersIcon,
  ServerIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/Icons";
import { MetricStrip } from "@/components/ui/MetricStrip";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  CLOUDWISE_CONFIG,
  DEPLOYMENT_MODELS,
  OFFICIAL_PARAM_CARDS,
  PROJECT_INFO,
  RATE_CARD,
  SERVICE_MODELS,
  type DeploymentModelInfo,
  type ServiceModelInfo,
} from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `How We Decide — ${PROJECT_INFO.name}`,
  description:
    "See the exact assumptions, scaling rules, pricing, and cloud service models behind every CloudWise estimate.",
};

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

export default function HowWeDecidePage() {
  const paramMetrics = OFFICIAL_PARAM_CARDS.map((p) => ({
    id: p.id,
    label: p.label,
    value: p.value,
    detail: p.detail,
  }));

  const rateCardRows = [
    ...RATE_CARD.iaasTiers.map((tier) => ({
      option: tier.label,
      price: `₹${tier.hourlyPriceInr}/hour`,
      note: `${tier.capacityRps} RPS capacity (${Math.round(
        tier.capacityRps * CLOUDWISE_CONFIG.targetUtilisation
      )} RPS at 70% target load)`,
    })),
    {
      option: "Reserved IaaS",
      price: "40% discount",
      note: `All ${CLOUDWISE_CONFIG.monthHours} hours charged monthly for peak required instances`,
    },
    {
      option: "PaaS",
      price: `₹${RATE_CARD.paas.hourlyPriceInr}/hour/instance`,
      note: `${RATE_CARD.paas.capacityRps} RPS capacity (105 RPS at 70% target load)`,
    },
    {
      option: "SaaS",
      price: `₹${RATE_CARD.saas.monthlyPricePerUserInr}/user/month`,
      note: "Unlimited RPS (plus storage & outbound transfer rates)",
    },
    {
      option: "On-premises",
      price: "₹2,40,000 / 36 mos + ₹3,000/mo",
      note: `${RATE_CARD.onPremise.capacityRps} RPS capacity per dedicated server (280 RPS at 70% load)`,
    },
    {
      option: "Storage",
      price: `₹${RATE_CARD.storagePerGbMonthInr}/GB/month`,
      note: "Applied once across all five comparable options",
    },
    {
      option: "Data transfer out",
      price: `₹${RATE_CARD.dataTransferOutPerGbInr}/GB`,
      note: "Applied once across all five comparable options",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        section="How We Decide"
        title="Methodology, scaling rules & pricing"
        description="See the exact assumptions, scaling rules, and pricing behind every estimate."
        actions={
          <Link
            href="/advisor"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <span>Create cost estimate</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        }
      />

      {/* 1. Core Assumptions */}
      <section aria-labelledby="constants-heading" className="space-y-3">
        <h2
          id="constants-heading"
          className="text-base font-semibold tracking-tight text-foreground"
        >
          1. Core assumptions
        </h2>
        <MetricStrip items={paramMetrics} ariaLabel="Core sizing assumptions" />
      </section>

      {/* 2. Instance Sizing & Warmup Delay */}
      <section
        aria-labelledby="formulas-heading"
        className="card-surface space-y-5 rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <div>
          <h2
            id="formulas-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            2. Instance sizing &amp; 1-hour scale-up delay
          </h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            Used consistently across Cost Advisor and Elasticity Simulator.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2.5 rounded-lg border border-border-subtle bg-surface-muted p-4">
            <h3 className="text-sm font-semibold text-foreground">
              Hourly instance requirement
            </h3>
            <p className="text-xs leading-5 text-foreground-secondary">
              Each hour, required instances equal incoming requests divided by
              70% of node capacity, rounded up, with a minimum floor of{" "}
              <span className="font-mono tabular-nums text-foreground">
                {CLOUDWISE_CONFIG.minimumInstances}
              </span>{" "}
              active instance.
            </p>
            <div className="rounded-md border border-border-subtle bg-surface px-3.5 py-2.5 font-mono text-xs leading-5 text-accent">
              instances(h) = max(1, ceil(Demand_RPS[h] / (Capacity_RPS × 0.70)))
            </div>
          </div>

          <div className="min-w-0 space-y-2.5 rounded-lg border border-border-subtle bg-surface-muted p-4">
            <h3 className="text-sm font-semibold text-foreground">
              One-hour provisioning warmup lag
            </h3>
            <p className="text-xs leading-5 text-foreground-secondary">
              When hourly demand jumps above the previous hour&apos;s capacity,
              newly launched nodes take 1 hour to become ready. Hours where
              available instances remain below required count are flagged as
              shortfall hours.
            </p>
            <div className="space-y-1 rounded-md border border-border-subtle bg-surface px-3.5 py-2.5 font-mono text-xs leading-5 text-accent">
              <p>If Required[h] &gt; Required[h − 1]: Available[h] = Required[h − 1]</p>
              <p>Otherwise: Available[h] = Required[h]</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Pricing & Rate Card (All 9 Official Rows) */}
      <section
        aria-labelledby="rate-card-heading"
        className="card-surface overflow-hidden rounded-xl border border-border-subtle bg-surface"
      >
        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <h2
            id="rate-card-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            3. Pricing &amp; rate card
          </h2>
          <p className="mt-1 text-xs text-foreground-secondary">
            Storage (₹2/GB/month) and outbound transfer (₹5/GB) are added once
            across all five comparable hosting options.
          </p>
        </div>

        {/* Desktop & Tablet Clean 3-Column Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                <th className="px-5 py-2.5 font-medium sm:px-6">Option</th>
                <th className="px-4 py-2.5 text-right font-medium">Price</th>
                <th className="px-5 py-2.5 font-medium sm:px-6">
                  Capacity / Note
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {rateCardRows.map((row) => (
                <tr key={row.option} className="hover:bg-surface-muted/60">
                  <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                    {row.option}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                    {row.price}
                  </td>
                  <td className="px-5 py-3 text-foreground-secondary sm:px-6">
                    {row.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Rate Card List */}
        <div className="divide-y divide-border-subtle md:hidden">
          {rateCardRows.map((row) => (
            <div key={row.option} className="space-y-1 px-4 py-3 text-xs">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {row.option}
                </span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {row.price}
                </span>
              </div>
              <p className="text-[11px] leading-4 text-foreground-secondary">
                {row.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Decision Tree */}
      <section
        aria-labelledby="rules-heading"
        className="card-surface rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <h2
          id="rules-heading"
          className="text-base font-semibold tracking-tight text-foreground"
        >
          4. Recommendation decision rules
        </h2>

        <ol className="mt-4 divide-y divide-border-subtle text-sm leading-6">
          <li className="flex gap-4 py-3.5 first:pt-0">
            <span className="font-mono text-xs font-medium text-accent">
              01
            </span>
            <div>
              <p className="font-medium text-foreground">
                On-premises residency check
              </p>
              <p className="mt-0.5 text-xs leading-5 text-foreground-secondary">
                If data must stay in your own data center, multi-tenant public
                cloud options are excluded and CloudWise recommends{" "}
                <strong className="font-semibold text-foreground">
                  Private Cloud (Private IaaS / On-premises)
                </strong>
                .
              </p>
            </div>
          </li>
          <li className="flex gap-4 py-3.5">
            <span className="font-mono text-xs font-medium text-accent">
              02
            </span>
            <div>
              <p className="font-medium text-foreground">
                OS-level control check
              </p>
              <p className="mt-0.5 text-xs leading-5 text-foreground-secondary">
                When OS-level control is required without an in-your-own-data-center
                lock, PaaS and SaaS are eliminated. CloudWise selects{" "}
                <strong className="font-semibold text-foreground">
                  IaaS (Reserved)
                </strong>{" "}
                or{" "}
                <strong className="font-semibold text-foreground">
                  IaaS (On-Demand)
                </strong>{" "}
                on Public Cloud based on the lower 720-hour total.
              </p>
            </div>
          </li>
          <li className="flex gap-4 py-3.5 last:pb-0">
            <span className="font-mono text-xs font-medium text-accent">
              03
            </span>
            <div>
              <p className="font-medium text-foreground">
                Cost &amp; operational simplicity optimization
              </p>
              <p className="mt-0.5 text-xs leading-5 text-foreground-secondary">
                When neither constraint restricts the stack, CloudWise compares
                PaaS, On-demand IaaS, Reserved IaaS, and SaaS by monthly total,
                preferring{" "}
                <strong className="font-semibold text-foreground">PaaS</strong>{" "}
                when within 5% of raw IaaS to eliminate OS maintenance overhead.
              </p>
            </div>
          </li>
        </ol>
      </section>

      {/* 5. Cloud Service & Deployment Models Reference */}
      <section aria-labelledby="cloud-models-heading" className="space-y-6">
        <div>
          <h2
            id="cloud-models-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            5. Cloud service &amp; deployment models
          </h2>
          <p className="mt-1 text-xs text-foreground-secondary">
            How responsibility split and infrastructure ownership differ across
            service and deployment models.
          </p>
        </div>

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

      {/* 6. Important Limitations */}
      <section
        aria-labelledby="limitations-heading"
        className="card-surface rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <h2
          id="limitations-heading"
          className="text-base font-semibold tracking-tight text-foreground"
        >
          6. Important limitations
        </h2>
        <p className="mt-1 text-xs text-foreground-secondary">
          Modeling boundaries applied across every CloudWise estimate so options
          remain directly comparable.
        </p>
        <ul className="mt-4 grid gap-3 text-xs leading-5 text-foreground-secondary sm:grid-cols-2">
          <li className="rounded-lg border border-border-subtle bg-surface-muted p-3.5">
            <strong className="block font-medium text-foreground">
              Fixed 720-hour billing month
            </strong>
            Monthly totals project the 24-hour traffic profile uniformly across 30
            days (720 hours) without seasonal spikes or weekday/weekend variance.
          </li>
          <li className="rounded-lg border border-border-subtle bg-surface-muted p-3.5">
            <strong className="block font-medium text-foreground">
              Deterministic 1-hour scale-up delay
            </strong>
            Auto-scaling reacts at 1-hour boundaries above 70% utilization; actual
            production burst mitigation (such as pre-warming or sub-minute autoscaling)
            is not modeled.
          </li>
          <li className="rounded-lg border border-border-subtle bg-surface-muted p-3.5">
            <strong className="block font-medium text-foreground">
              Uniform rate-card storage &amp; transfer
            </strong>
            Storage (₹2/GB/month) and outbound transfer (₹5/GB) are added equally
            to all five options rather than assuming provider-bundled quotas.
          </li>
          <li className="rounded-lg border border-border-subtle bg-surface-muted p-3.5">
            <strong className="block font-medium text-foreground">
              Synthetic baseline templates
            </strong>
            Built-in starter profiles use synthetic hourly curves for rapid
            exploration and are not real production telemetry.
          </li>
        </ul>
      </section>
    </div>
  );
}
