import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { MetricStrip } from "@/components/ui/MetricStrip";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  CLOUDWISE_CONFIG,
  OFFICIAL_PARAM_CARDS,
  PROJECT_INFO,
  RATE_CARD,
} from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `How We Decide — ${PROJECT_INFO.name}`,
  description:
    "Transparent mathematical formulas, official rate card, recommendation rules, and elasticity delay modelling behind CloudWise.",
};

export default function HowWeDecidePage() {
  const paramMetrics = OFFICIAL_PARAM_CARDS.map((p) => ({
    id: p.id,
    label: p.label,
    value: p.value,
    detail: p.detail,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        section="How We Decide"
        title="Methodology, formulas & rate card"
        description="Every recommendation and rupee figure in CloudWise comes from deterministic, auditable equations and the official Problem 2 rate card."
        actions={
          <Link
            href="/advisor"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <span>Run Cost Advisor</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        }
      />

      {/* 1. Official Parameters */}
      <section aria-labelledby="constants-heading" className="space-y-3">
        <h2
          id="constants-heading"
          className="text-base font-semibold tracking-tight text-foreground"
        >
          1. Official simulation constants
        </h2>
        <MetricStrip
          items={paramMetrics}
          ariaLabel="Official simulation constants"
        />
      </section>

      {/* 2. Sizing & Delay Equations */}
      <section
        aria-labelledby="formulas-heading"
        className="card-surface space-y-5 rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <div>
          <h2
            id="formulas-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            2. Instance sizing & 1-hour scale-up delay
          </h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            Used identically across Cost Advisor, Elasticity Simulator, and the
            REST estimate engine.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border-subtle bg-surface-muted p-4">
            <h3 className="text-sm font-semibold text-foreground">
              Hourly instance requirement
            </h3>
            <pre className="mt-2 max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-border-subtle bg-surface px-3 py-2 font-mono text-xs text-accent">
              instances(h) = max(1, ceil(RPS[h] / (capacity × 0.70)))
            </pre>
            <p className="mt-2 text-xs leading-5 text-foreground-secondary">
              At 70% target utilisation, a 100 RPS Small IaaS node handles up to
              70 RPS before scaling out. Floor is always{" "}
              <span className="font-mono tabular-nums">
                {CLOUDWISE_CONFIG.minimumInstances}
              </span>{" "}
              instance.
            </p>
          </div>

          <div className="min-w-0 rounded-lg border border-border-subtle bg-surface-muted p-4">
            <h3 className="text-sm font-semibold text-foreground">
              One-hour provisioning lag
            </h3>
            <pre className="mt-2 max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-border-subtle bg-surface px-3 py-2 font-mono text-xs text-accent">
              actual[h] = required[h] &gt; required[h-1] ? required[h-1] :
              required[h]
            </pre>
            <p className="mt-2 text-xs leading-5 text-foreground-secondary">
              When traffic rises above the previous hour’s provisioned target,
              new nodes take 1 hour to spin up. Hours where{" "}
              <code className="font-mono text-foreground">
                actual[h] &lt; required[h]
              </code>{" "}
              are flagged as capacity shortfall hours.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Official Rate Card Table */}
      <section
        aria-labelledby="rate-card-heading"
        className="card-surface overflow-hidden rounded-xl border border-border-subtle bg-surface"
      >
        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <h2
            id="rate-card-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            3. Official Problem 2 rate card
          </h2>
          <p className="mt-1 text-xs text-foreground-secondary">
            Rate-card-based modelling assumption: storage (₹2/GB/month) and
            outbound transfer (₹5/GB) are added separately once to all five
            comparable options.
          </p>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                <th className="px-5 py-2.5 font-medium sm:px-6">
                  Model / Component
                </th>
                <th className="px-4 py-2.5 text-right font-medium">Price</th>
                <th className="px-5 py-2.5 font-medium sm:px-6">
                  Capacity & billing rule
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {RATE_CARD.iaasTiers.map((tier) => (
                <tr key={tier.id} className="hover:bg-surface-muted/60">
                  <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                    {tier.label}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                    ₹{tier.hourlyPriceInr}/hour
                  </td>
                  <td className="px-5 py-3 font-mono tabular-nums text-foreground-secondary sm:px-6">
                    {tier.capacityRps} RPS (
                    {Math.round(
                      tier.capacityRps * CLOUDWISE_CONFIG.targetUtilisation
                    )}{" "}
                    RPS @ 70%)
                  </td>
                </tr>
              ))}
              <tr className="hover:bg-surface-muted/60">
                <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                  Reserved IaaS
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                  40% discount
                </td>
                <td className="px-5 py-3 text-foreground-secondary sm:px-6">
                  All {CLOUDWISE_CONFIG.monthHours} hours charged for peak
                  required instances
                </td>
              </tr>
              <tr className="hover:bg-surface-muted/60">
                <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                  PaaS
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                  ₹{RATE_CARD.paas.hourlyPriceInr}/hour/instance
                </td>
                <td className="px-5 py-3 font-mono tabular-nums text-foreground-secondary sm:px-6">
                  {RATE_CARD.paas.capacityRps} RPS (105 RPS @ 70%)
                </td>
              </tr>
              <tr className="hover:bg-surface-muted/60">
                <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                  SaaS
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                  ₹{RATE_CARD.saas.monthlyPricePerUserInr}/user/month
                </td>
                <td className="px-5 py-3 text-foreground-secondary sm:px-6">
                  Unlimited RPS (plus rate-card storage & transfer)
                </td>
              </tr>
              <tr className="hover:bg-surface-muted/60">
                <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                  On-premise
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                  ₹2,40,000 / 36 + ₹3,000/mo
                </td>
                <td className="px-5 py-3 font-mono tabular-nums text-foreground-secondary sm:px-6">
                  {RATE_CARD.onPremise.capacityRps} RPS (280 RPS @ 70%)
                </td>
              </tr>
              <tr className="hover:bg-surface-muted/60">
                <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                  Storage
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                  ₹{RATE_CARD.storagePerGbMonthInr}/GB/month
                </td>
                <td className="px-5 py-3 text-foreground-secondary sm:px-6">
                  Applied once across all five comparable options
                </td>
              </tr>
              <tr className="hover:bg-surface-muted/60">
                <td className="px-5 py-3 font-medium text-foreground sm:px-6">
                  Data transfer out
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                  ₹{RATE_CARD.dataTransferOutPerGbInr}/GB
                </td>
                <td className="px-5 py-3 text-foreground-secondary sm:px-6">
                  Applied once across all five comparable options
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Rate Card List */}
        <div className="divide-y divide-border-subtle md:hidden">
          {RATE_CARD.iaasTiers.map((tier) => (
            <div key={tier.id} className="space-y-1 px-4 py-3 text-xs">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {tier.label}
                </span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  ₹{tier.hourlyPriceInr}/hour
                </span>
              </div>
              <p className="font-mono text-[11px] tabular-nums text-foreground-secondary">
                {tier.capacityRps} RPS (
                {Math.round(
                  tier.capacityRps * CLOUDWISE_CONFIG.targetUtilisation
                )}{" "}
                RPS @ 70%)
              </p>
            </div>
          ))}
          <div className="space-y-1 px-4 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">Reserved IaaS</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                40% discount
              </span>
            </div>
            <p className="text-[11px] text-foreground-secondary">
              All {CLOUDWISE_CONFIG.monthHours} hours charged for peak required instances
            </p>
          </div>
          <div className="space-y-1 px-4 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">PaaS</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                ₹{RATE_CARD.paas.hourlyPriceInr}/hour/instance
              </span>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-foreground-secondary">
              {RATE_CARD.paas.capacityRps} RPS (105 RPS @ 70%)
            </p>
          </div>
          <div className="space-y-1 px-4 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">SaaS</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                ₹{RATE_CARD.saas.monthlyPricePerUserInr}/user/month
              </span>
            </div>
            <p className="text-[11px] text-foreground-secondary">
              Unlimited RPS (plus rate-card storage &amp; transfer)
            </p>
          </div>
          <div className="space-y-1 px-4 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">On-premise</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                ₹2,40,000 / 36 + ₹3,000/mo
              </span>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-foreground-secondary">
              {RATE_CARD.onPremise.capacityRps} RPS (280 RPS @ 70%)
            </p>
          </div>
          <div className="space-y-1 px-4 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">Storage</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                ₹{RATE_CARD.storagePerGbMonthInr}/GB/month
              </span>
            </div>
            <p className="text-[11px] text-foreground-secondary">
              Applied once across all five comparable options
            </p>
          </div>
          <div className="space-y-1 px-4 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">
                Data transfer out
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                ₹{RATE_CARD.dataTransferOutPerGbInr}/GB
              </span>
            </div>
            <p className="text-[11px] text-foreground-secondary">
              Applied once across all five comparable options
            </p>
          </div>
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
                Campus data residency check
              </p>
              <p className="mt-0.5 text-xs leading-5 text-foreground-secondary">
                If data must remain on campus, multi-tenant public cloud options
                are excluded and CloudWise recommends{" "}
                <strong className="font-semibold text-foreground">
                  Private Cloud (Private IaaS / On-Premise)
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
                When OS-level control is required without campus lock, PaaS and
                SaaS are eliminated. CloudWise selects{" "}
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
                Cost & operational simplicity optimization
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
    </div>
  );
}
