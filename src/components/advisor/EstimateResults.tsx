"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ActivityIcon,
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  DatabaseIcon,
} from "@/components/Icons";
import type { FullEstimateResponse } from "@/types/estimate";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function EstimateResults({
  estimate,
}: {
  estimate: FullEstimateResponse;
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedSharePath, setSavedSharePath] = useState<string | null>(null);

  const { costEstimate, recommendation, elasticity, workload } = estimate;
  const maxTotal = Math.max(
    ...costEstimate.models.map((m) => m.totalMonthlyInr),
    1
  );

  const handleSaveScenario = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const payload = (await response.json()) as {
        sharePath?: string;
        error?: string;
      };
      if (!response.ok || !payload.sharePath) {
        setSaveError(
          payload.error ??
            "Unable to save scenario right now. Check database configuration."
        );
        return;
      }
      setSavedSharePath(payload.sharePath);
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Recommendation Summary */}
      <section
        aria-labelledby="recommendation-heading"
        className="card-surface rounded-2xl border-2 border-accent/40 bg-surface p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-accent-soft px-3 py-1 text-accent">
                Recommended Architecture
              </span>
              <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-foreground">
                {recommendation.recommendedDeploymentModel}
              </span>
            </div>
            <h2
              id="recommendation-heading"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              {recommendation.recommendedServiceModel}
            </h2>
            <p className="max-w-2xl text-sm leading-6 text-foreground-muted">
              {recommendation.headlineReason}
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-border-subtle bg-surface-muted p-4 text-left lg:min-w-52 lg:text-right">
            <p className="text-xs font-medium text-foreground-muted">
              Estimated Monthly Total (720h)
            </p>
            <p className="mt-1 font-mono text-3xl font-bold text-accent">
              {formatInr(recommendation.estimatedMonthlyTotalInr)}
            </p>
            <p className="mt-1 text-[11px] text-foreground-muted">
              Cheapest overall: {costEstimate.cheapestOverall.modelName} (
              {formatInr(costEstimate.cheapestOverall.totalMonthlyInr)})
            </p>
          </div>
        </div>

        {/* Action Toolbar: Save & Export PDF */}
        <div className="no-print mt-6 flex flex-wrap items-center gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={handleSaveScenario}
            disabled={saving}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            <DatabaseIcon className="size-4" />
            <span>
              {saving ? "Saving to Neon..." : "Save & Share Scenario"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
          >
            <span>Export PDF / Print Report</span>
          </button>

          <Link
            href="/simulator"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
          >
            <ActivityIcon className="size-4" />
            <span>Open Full Elasticity Simulator</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        {savedSharePath ? (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/40 bg-success-soft p-3.5 text-xs"
          >
            <div className="flex items-center gap-2 font-medium text-success">
              <CheckCircleIcon className="size-4 shrink-0" />
              <span>Scenario saved to Neon PostgreSQL.</span>
            </div>
            <Link
              href={savedSharePath}
              className="inline-flex items-center gap-1 font-mono font-semibold text-accent underline underline-offset-2"
            >
              <span>Open shareable link ({savedSharePath})</span>
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </div>
        ) : null}

        {saveError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-error/40 bg-error-soft p-3.5 text-xs font-medium text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        ) : null}

        {/* Decision Rules & Rejected Alternatives */}
        <div className="mt-6 grid gap-6 border-t border-border-subtle pt-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Transparent Rules Triggered
            </h3>
            <ul className="mt-3 space-y-2">
              {recommendation.rulesTriggered.map((rule) => (
                <li
                  key={rule}
                  className="flex items-start gap-2 text-xs leading-5 text-foreground-muted"
                >
                  <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-success" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-foreground">
              Why Alternative Models Were Less Suitable
            </h3>
            <ul className="mt-3 space-y-2.5">
              {recommendation.alternativesRejected.map((alt) => (
                <li
                  key={alt.model}
                  className="rounded-lg border border-border-subtle bg-surface-muted/50 p-3 text-xs leading-5"
                >
                  <p className="font-semibold text-foreground">{alt.model}</p>
                  <p className="mt-0.5 text-foreground-muted">{alt.reason}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5-Model Cost Comparison Table */}
      <section
        aria-labelledby="cost-comparison-heading"
        className="card-surface rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8"
      >
        <div className="mb-4">
          <h2
            id="cost-comparison-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            720-Hour Monthly Cost Comparison (All 5 Models)
          </h2>
          <p className="text-xs leading-5 text-foreground-muted">
            Separate compute, storage (₹2/GB/month), and outbound data transfer
            (₹5/GB) breakdowns using the official rate card.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border text-foreground-muted">
                <th className="py-3 pr-4 font-semibold">Model</th>
                <th className="px-3 py-3 font-semibold">Sizing / Tier</th>
                <th className="px-3 py-3 text-right font-semibold">Compute</th>
                <th className="px-3 py-3 text-right font-semibold">Storage</th>
                <th className="px-3 py-3 text-right font-semibold">
                  Transfer
                </th>
                <th className="py-3 pl-3 text-right font-semibold">
                  Monthly Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {costEstimate.models.map((model) => {
                const isCheapest =
                  model.modelId === costEstimate.cheapestOverall.modelId;
                const widthPct = Math.max(
                  4,
                  Math.round((model.totalMonthlyInr / maxTotal) * 100)
                );

                return (
                  <tr key={model.modelId} className="align-top">
                    <td className="py-3.5 pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-foreground">
                          {model.modelName}
                        </span>
                        {isCheapest ? (
                          <span className="rounded bg-success-soft px-1.5 py-0.5 text-[10px] font-semibold text-success">
                            Lowest Cost
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] leading-4 text-foreground-muted">
                        {model.assumptionNote}
                      </p>
                      <div className="mt-2 h-1.5 w-full max-w-52 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-foreground-muted">
                      <p className="font-medium text-foreground">
                        {model.selectedTierLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px]">
                        {model.capacitySummary}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-foreground">
                      {formatInr(model.computeMonthlyInr)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-foreground">
                      {formatInr(model.storageMonthlyInr)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-foreground">
                      {formatInr(model.transferMonthlyInr)}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-mono text-sm font-bold text-foreground">
                      {formatInr(model.totalMonthlyInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
            Calculation Assumptions & Anti-Double-Counting Notes
          </h3>
          <ul className="mt-2 space-y-1 text-xs leading-5 text-foreground-muted">
            {costEstimate.assumptions.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1 shrink-0 rounded-full bg-accent"
                />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Optimization & Break-Even + Elasticity Snapshot */}
      <div className="grid gap-4 lg:grid-cols-3">
        <article className="card-surface rounded-2xl border border-border-subtle bg-surface p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            Mixed Reserved + On-Demand Plan
          </p>
          <h3 className="mt-1.5 text-base font-bold text-foreground">
            {costEstimate.mixedPlan.reservedBaseInstances} Reserved Base (
            {costEstimate.mixedPlan.tierLabel})
          </h3>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {formatInr(costEstimate.mixedPlan.totalMonthlyInr)}/mo
          </p>
          <p className="mt-2 text-xs leading-5 text-foreground-muted">
            Reserved compute:{" "}
            <span className="font-mono text-foreground">
              {formatInr(costEstimate.mixedPlan.reservedComputeInr)}
            </span>{" "}
            + burst compute:{" "}
            <span className="font-mono text-foreground">
              {formatInr(costEstimate.mixedPlan.ondemandBurstComputeInr)}
            </span>
            . Saves{" "}
            <strong className="text-foreground">
              {formatInr(
                Math.max(0, costEstimate.mixedPlan.savingsVsBestSingleIaaSInr)
              )}
            </strong>{" "}
            vs single-mode IaaS.
          </p>
        </article>

        <article className="card-surface rounded-2xl border border-border-subtle bg-surface p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal">
            On-Premise Break-Even Analysis
          </p>
          <h3 className="mt-1.5 text-base font-bold text-foreground">
            {costEstimate.onPremiseBreakEven.breakEvenMonths !== null
              ? `${costEstimate.onPremiseBreakEven.breakEvenMonths} Months to Break Even`
              : "No Break-Even vs Cloud"}
          </h3>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {formatInr(costEstimate.onPremiseBreakEven.totalCapexInr)} CapEx
          </p>
          <p className="mt-2 text-xs leading-5 text-foreground-muted">
            {costEstimate.onPremiseBreakEven.summary}
          </p>
        </article>

        <article className="card-surface rounded-2xl border border-border-subtle bg-surface p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            Elasticity Snapshot ({elasticity.modelLabel})
          </p>
          <h3 className="mt-1.5 text-base font-bold text-foreground">
            {elasticity.underProvisionedHours.length} Lag-Affected{" "}
            {elasticity.underProvisionedHours.length === 1 ? "Hour" : "Hours"}
          </h3>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {elasticity.scalingSavingsPercent}% Compute Saved
          </p>
          <p className="mt-2 text-xs leading-5 text-foreground-muted">
            Peak fixed provisioning requires {elasticity.fixedPeakInstances}{" "}
            instances ({elasticity.overProvisioningWastePercent}% idle waste) vs{" "}
            {elasticity.avgRequiredInstances} avg elastic instances, saving{" "}
            <strong className="text-foreground">
              {formatInr(elasticity.scalingSavingsMonthlyInr)}/mo
            </strong>
            .
          </p>
        </article>
      </div>
    </div>
  );
}
