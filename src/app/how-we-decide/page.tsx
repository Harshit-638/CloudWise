import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import {
  CLOUDWISE_CONFIG,
  OFFICIAL_PARAM_CARDS,
  PROJECT_INFO,
  RATE_CARD,
} from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `How We Decide — ${PROJECT_INFO.name}`,
  description:
    "Transparent mathematical formulas, official ABES rate card, recommendation rules, and elasticity delay modelling behind CloudWise.",
};

export default function HowWeDecidePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
            {PROJECT_INFO.problemStatement}
          </span>
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-foreground">
            Methodology & Architecture
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          How CloudWise Decides & Calculates Costs
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          Every recommendation and rupee figure in CloudWise comes from
          deterministic, transparent formulas using the official Problem 2 rate
          card and parameters.
        </p>
      </header>

      {/* Official Constants */}
      <section aria-labelledby="constants-heading" className="space-y-3">
        <h2 id="constants-heading" className="text-lg font-bold text-foreground">
          1. Official Simulation Parameters
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {OFFICIAL_PARAM_CARDS.map((param) => (
            <article
              key={param.id}
              className="card-surface rounded-xl border border-border-subtle bg-surface p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                {param.label}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-foreground">
                {param.value}
              </p>
              <p className="mt-1.5 text-xs text-foreground-muted">
                {param.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Official Formulas */}
      <section
        aria-labelledby="formulas-heading"
        className="card-surface space-y-4 rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <h2 id="formulas-heading" className="text-lg font-bold text-foreground">
          2. Core Sizing & Elasticity Formulas
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
            <h3 className="text-sm font-bold text-foreground">
              Hourly Instance Sizing
            </h3>
            <p className="mt-2 rounded-lg bg-surface px-3 py-2 font-mono text-xs text-accent">
              instances(h) = max(1, ceil(RPS[h] / (capacity × 0.70)))
            </p>
            <p className="mt-2 text-xs leading-5 text-foreground-muted">
              At 70% target utilisation, a 100 RPS Small IaaS node safely handles
              70 RPS before autoscaling adds another instance. Floor is always{" "}
              {CLOUDWISE_CONFIG.minimumInstances}.
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
            <h3 className="text-sm font-bold text-foreground">
              1-Hour Scale-Up Delay
            </h3>
            <p className="mt-2 rounded-lg bg-surface px-3 py-2 font-mono text-xs text-accent">
              actual[h] = required[h] &gt; required[h-1] ? required[h-1] :
              required[h]
            </p>
            <p className="mt-2 text-xs leading-5 text-foreground-muted">
              When hourly demand jumps above the previous hour’s target, new
              instances take 1 hour to boot. Any hour where{" "}
              <code className="font-mono">actual[h] &lt; required[h]</code> is
              flagged as under-provisioned.
            </p>
          </div>
        </div>
      </section>

      {/* Official Rate Card Table */}
      <section
        aria-labelledby="rate-card-heading"
        className="card-surface rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <h2
          id="rate-card-heading"
          className="mb-4 text-lg font-bold text-foreground"
        >
          3. Official CloudWise Rate Card
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border text-foreground-muted">
                <th className="py-2.5 pr-4 font-semibold">Model / Component</th>
                <th className="px-3 py-2.5 font-semibold">Price</th>
                <th className="py-2.5 pl-3 font-semibold">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {RATE_CARD.iaasTiers.map((tier) => (
                <tr key={tier.id}>
                  <td className="py-2.5 pr-4 font-semibold text-foreground">
                    {tier.label}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-foreground">
                    ₹{tier.hourlyPriceInr}/hour
                  </td>
                  <td className="py-2.5 pl-3 font-mono text-foreground-muted">
                    {tier.capacityRps} RPS (
                    {Math.round(
                      tier.capacityRps * CLOUDWISE_CONFIG.targetUtilisation
                    )}{" "}
                    RPS @ 70%)
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-foreground">
                  Reserved IaaS
                </td>
                <td className="px-3 py-2.5 font-mono text-foreground">
                  40% discount
                </td>
                <td className="py-2.5 pl-3 text-foreground-muted">
                  All {CLOUDWISE_CONFIG.monthHours} hours charged for peak
                  instances
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-foreground">
                  PaaS
                </td>
                <td className="px-3 py-2.5 font-mono text-foreground">
                  ₹{RATE_CARD.paas.hourlyPriceInr}/hour/instance
                </td>
                <td className="py-2.5 pl-3 font-mono text-foreground-muted">
                  {RATE_CARD.paas.capacityRps} RPS (105 RPS @ 70%)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-foreground">
                  SaaS
                </td>
                <td className="px-3 py-2.5 font-mono text-foreground">
                  ₹{RATE_CARD.saas.monthlyPricePerUserInr}/user/month
                </td>
                <td className="py-2.5 pl-3 text-foreground-muted">
                  Unlimited RPS (plus rate-card storage & transfer)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-foreground">
                  On-premise
                </td>
                <td className="px-3 py-2.5 font-mono text-foreground">
                  ₹2,40,000 / 36 mos + ₹3,000/month
                </td>
                <td className="py-2.5 pl-3 font-mono text-foreground-muted">
                  {RATE_CARD.onPremise.capacityRps} RPS (280 RPS @ 70%)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-foreground">
                  Storage
                </td>
                <td className="px-3 py-2.5 font-mono text-foreground">
                  ₹{RATE_CARD.storagePerGbMonthInr}/GB/month
                </td>
                <td className="py-2.5 pl-3 text-foreground-muted">
                  Applied once across all 5 models (rate-card assumption)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-foreground">
                  Data transfer out
                </td>
                <td className="px-3 py-2.5 font-mono text-foreground">
                  ₹{RATE_CARD.dataTransferOutPerGbInr}/GB
                </td>
                <td className="py-2.5 pl-3 text-foreground-muted">
                  Applied once across all 5 models (rate-card assumption)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Decision Rules */}
      <section
        aria-labelledby="rules-heading"
        className="card-surface space-y-4 rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <h2 id="rules-heading" className="text-lg font-bold text-foreground">
          4. Transparent Recommendation Decision Tree
        </h2>
        <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-6 text-foreground-muted">
          <li>
            <strong className="text-foreground">
              Campus Data Residency Check:
            </strong>{" "}
            If data must stay on campus, multi-tenant public cloud options are
            excluded and CloudWise recommends{" "}
            <strong>Private Cloud (Private IaaS / On-Premise)</strong>.
          </li>
          <li>
            <strong className="text-foreground">
              OS-Level Control Check:
            </strong>{" "}
            If root/OS control is required (and campus residency is false), PaaS
            and SaaS are eliminated. CloudWise picks{" "}
            <strong>IaaS (Reserved)</strong> or{" "}
            <strong>IaaS (On-Demand)</strong> based on the lower 720-hour
            monthly total.
          </li>
          <li>
            <strong className="text-foreground">
              Managed Cost & Ops Optimization:
            </strong>{" "}
            When neither constraint restricts the stack, CloudWise compares
            PaaS, On-demand IaaS, Reserved IaaS, and SaaS by total monthly cost,
            preferring <strong>PaaS</strong> when within 5% of raw IaaS to avoid
            OS maintenance overhead.
          </li>
        </ol>

        <div className="pt-2">
          <Link
            href="/advisor"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            <span>Try These Rules in Cost Advisor</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
