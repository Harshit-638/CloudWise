"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ActivityIcon,
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  DatabaseIcon,
  PrinterIcon,
} from "@/components/Icons";
import { CopyLinkButton } from "@/components/scenarios/CopyLinkButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { FullEstimateResponse } from "@/types/estimate";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCustomerCopy(text: string): string {
  return text
    .replace(/on the college campus/gi, "in your own data center")
    .replace(/outside campus-controlled hardware/gi, "outside customer-controlled hardware")
    .replace(/outside the campus network/gi, "outside your internal network")
    .replace(/college-controlled infrastructure/gi, "your own data center infrastructure")
    .replace(/Campus Residency/g, "On-Premises Residency")
    .replace(/Campus Hardware Cost/g, "On-Premises Hardware Cost")
    .replace(/campus data residency/gi, "on-premises data residency")
    .replace(/campus residency/gi, "on-premises residency")
    .replace(/campus lock/gi, "on-premises lock")
    .replace(/Private Campus Hardware/g, "On-Premises Hardware")
    .replace(/1 Campus Server/g, "1 Dedicated Server");
}

export function EstimateResults({
  estimate,
  isSample = false,
}: {
  estimate: FullEstimateResponse;
  isSample?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedSharePath, setSavedSharePath] = useState<string | null>(null);

  const { costEstimate, recommendation, elasticity, workload } = estimate;

  // Dual-scale handling for SaaS outlier readability:
  // If SaaS exceeds 3x the highest infrastructure model total, plot infrastructure
  // models on their own proportional scale and display SaaS explicitly as an outlier row.
  const infraModels = costEstimate.models.filter((m) => m.modelId !== "saas");
  const saasModel = costEstimate.models.find((m) => m.modelId === "saas");
  const maxInfraTotal = Math.max(
    ...infraModels.map((m) => m.totalMonthlyInr),
    1
  );
  const saasIsOutlier = Boolean(
    saasModel && saasModel.totalMonthlyInr > maxInfraTotal * 3
  );
  const chartScaleMax = saasIsOutlier
    ? maxInfraTotal
    : Math.max(...costEstimate.models.map((m) => m.totalMonthlyInr), 1);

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
    <div className="space-y-6 print-compact-gap">
      {/* Print/PDF Report Header (starts right at top of Page 1) */}
      <div className="print-only border-b border-border pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-foreground-muted">
              CloudWise · Cloud Cost &amp; Architecture Report
            </p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-foreground">
              {workload.workloadName}
            </h1>
          </div>
          <div className="text-right text-xs text-foreground-muted">
            <p className="font-mono tabular-nums">
              {workload.users.toLocaleString("en-IN")} users ·{" "}
              {workload.storageGB} GB · {workload.monthlyDataTransferGB} GB/mo
            </p>
            <p>720-hour billing month · 70% target utilization</p>
          </div>
        </div>
      </div>

      {/* Recommendation Summary (MONTRA + Linear) */}
      <section
        aria-labelledby="recommendation-heading"
        className="card-surface rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="accent" dot>
                Recommended architecture
              </StatusBadge>
              <StatusBadge tone="neutral">
                {recommendation.recommendedDeploymentModel}
              </StatusBadge>
            </div>
            <h2
              id="recommendation-heading"
              className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
            >
              {recommendation.recommendedServiceModel}
            </h2>
            <p className="max-w-2xl text-sm leading-6 text-foreground-secondary">
              {formatCustomerCopy(recommendation.headlineReason)}
            </p>
          </div>

          <div className="shrink-0 rounded-lg border border-border-subtle bg-surface-muted px-5 py-4 lg:min-w-56 lg:text-right">
            <p className="text-xs text-foreground-muted">
              Estimated monthly total (720h)
            </p>
            <p className="mt-1 font-mono text-3xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatInr(recommendation.estimatedMonthlyTotalInr)}
            </p>
            <p className="mt-1 text-xs text-foreground-muted">
              Lowest cost:{" "}
              <span className="font-medium text-foreground">
                {costEstimate.cheapestOverall.modelName}
              </span>{" "}
              (
              <span className="font-mono tabular-nums">
                {formatInr(costEstimate.cheapestOverall.totalMonthlyInr)}
              </span>
              )
            </p>
          </div>
        </div>

        {/* Action Toolbar: Save & Export PDF */}
        <div className="no-print mt-5 flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-4">
          {!isSample ? (
            <button
              type="button"
              onClick={handleSaveScenario}
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              <DatabaseIcon className="size-4" />
              <span>
                {saving ? "Saving estimate..." : "Save & share scenario"}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <PrinterIcon className="size-4" />
            <span>Export PDF / Print report</span>
          </button>

          <Link
            href="/simulator"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <ActivityIcon className="size-4" />
            <span>Open elasticity simulator</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        {savedSharePath ? (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-xs"
          >
            <div className="flex items-center gap-2 font-medium text-success">
              <CheckCircleIcon className="size-4 shrink-0" />
              <span>Estimate saved to your saved scenarios.</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <CopyLinkButton href={savedSharePath} compact />
              <Link
                href={savedSharePath}
                className="inline-flex items-center gap-1 font-mono font-medium text-accent underline underline-offset-2"
              >
                <span>Open report ({savedSharePath})</span>
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </div>
          </div>
        ) : null}

        {saveError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-error/30 bg-error-soft px-4 py-3 text-xs font-medium text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        ) : null}

        {/* Rules Triggered & Unsuitable Alternatives */}
        <div className="mt-5 grid gap-6 border-t border-border-subtle pt-5 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Decision rules applied
            </h3>
            <ul className="mt-2.5 space-y-2">
              {recommendation.rulesTriggered.map((rule) => (
                <li
                  key={rule}
                  className="flex items-start gap-2 text-xs leading-5 text-foreground-secondary"
                >
                  <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-success" />
                  <span>{formatCustomerCopy(rule)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Why alternatives were not selected
            </h3>
            <ul className="mt-2.5 divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface-muted">
              {recommendation.alternativesRejected.map((alt) => (
                <li key={alt.model} className="px-3.5 py-2.5 text-xs leading-5">
                  <p className="font-medium text-foreground">{alt.model}</p>
                  <p className="mt-0.5 text-foreground-secondary">
                    {formatCustomerCopy(alt.reason)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5-Model Cost Comparison: Responsive Table (md+) + Stacked Cards (< md) */}
      <section
        aria-labelledby="cost-comparison-heading"
        className="card-surface overflow-hidden rounded-xl border border-border-subtle bg-surface"
      >
        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <h2
            id="cost-comparison-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            720-hour monthly cost comparison
          </h2>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Separate compute, storage (₹2/GB/month), and outbound data transfer
            (₹5/GB) across all five models.
          </p>
        </div>

        {/* Desktop / Print Data Table */}
        <div className="hidden overflow-x-auto md:block print-table-show">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                <th className="px-6 py-2.5 font-medium">Service option</th>
                <th className="px-3 py-2.5 font-medium">Sizing & capacity</th>
                <th className="px-3 py-2.5 text-right font-medium">Compute</th>
                <th className="px-3 py-2.5 text-right font-medium">Storage</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Transfer
                </th>
                <th className="px-6 py-2.5 text-right font-medium">
                  Monthly total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {costEstimate.models.map((model) => {
                const isCheapest =
                  model.modelId === costEstimate.cheapestOverall.modelId;

                return (
                  <tr
                    key={model.modelId}
                    className={`align-top transition-colors ${
                      isCheapest
                        ? "bg-success-soft/35"
                        : "hover:bg-surface-muted/60"
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {model.modelName}
                        </span>
                        {isCheapest ? (
                          <StatusBadge tone="success">Lowest cost</StatusBadge>
                        ) : null}
                      </div>
                      <details className="print-hide-summary group mt-1.5">
                        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[11px] font-medium text-accent hover:text-accent-hover">
                          <span>Calculation note</span>
                          <ChevronDownIcon className="size-3 transition-transform group-open:rotate-180" />
                        </summary>
                        <p className="mt-1 max-w-sm text-[11px] leading-4 text-foreground-secondary">
                          {formatCustomerCopy(model.assumptionNote)}
                        </p>
                      </details>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="font-medium text-foreground">
                        {formatCustomerCopy(model.selectedTierLabel)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-foreground-muted">
                        {model.capacitySummary}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-foreground">
                      {formatInr(model.computeMonthlyInr)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-foreground-secondary">
                      {formatInr(model.storageMonthlyInr)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-foreground-secondary">
                      {formatInr(model.transferMonthlyInr)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-foreground">
                      {formatInr(model.totalMonthlyInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Comparison Cards (< md, hidden in print) */}
        <div className="divide-y divide-border-subtle md:hidden print-cards-hide">
          {costEstimate.models.map((model) => {
            const isCheapest =
              model.modelId === costEstimate.cheapestOverall.modelId;

            return (
              <article
                key={model.modelId}
                className={`p-4 ${isCheapest ? "bg-success-soft/35" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {model.modelName}
                      </h3>
                      {isCheapest ? (
                        <StatusBadge tone="success">Lowest</StatusBadge>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-foreground-muted">
                      {formatCustomerCopy(model.selectedTierLabel)}
                    </p>
                  </div>
                  <p className="shrink-0 font-mono text-base font-semibold tabular-nums text-foreground">
                    {formatInr(model.totalMonthlyInr)}
                  </p>
                </div>

                <dl className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-border-subtle bg-surface-muted p-2.5 text-xs">
                  <div>
                    <dt className="text-[11px] text-foreground-muted">
                      Compute
                    </dt>
                    <dd className="font-mono font-medium tabular-nums text-foreground">
                      {formatInr(model.computeMonthlyInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-foreground-muted">
                      Storage
                    </dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {formatInr(model.storageMonthlyInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-foreground-muted">
                      Transfer
                    </dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {formatInr(model.transferMonthlyInr)}
                    </dd>
                  </div>
                </dl>

                <p className="mt-2 text-[11px] leading-4 text-foreground-secondary">
                  {formatCustomerCopy(model.assumptionNote)}
                </p>
              </article>
            );
          })}
        </div>

        {/* Rate-Card Assumptions Footer */}
        <div className="border-t border-border-subtle bg-surface-muted px-5 py-4 sm:px-6">
          <h3 className="text-xs font-semibold text-foreground">
            Rate-card-based modelling assumptions
          </h3>
          <ul className="mt-1.5 space-y-1 text-xs leading-5 text-foreground-secondary">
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

      {/* Dual-Scale Visual Cost Chart & IaaS VM Tier Comparison */}
      <section
        aria-labelledby="visual-cost-chart-heading"
        className="card-surface rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="visual-cost-chart-heading"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Cost composition chart
            </h2>
            <p className="text-xs text-foreground-secondary">
              {saasIsOutlier
                ? "Infrastructure options share a dedicated scale so Compute, Storage, and Transfer segments remain readable."
                : "Proportional monthly comparison across all five options."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" />
              Compute
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-teal" />
              Storage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-amber" />
              Transfer
            </span>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {(saasIsOutlier ? infraModels : costEstimate.models).map((model) => {
            const computePct =
              chartScaleMax > 0
                ? (model.computeMonthlyInr / chartScaleMax) * 100
                : 0;
            const storagePct =
              chartScaleMax > 0
                ? (model.storageMonthlyInr / chartScaleMax) * 100
                : 0;
            const transferPct =
              chartScaleMax > 0
                ? (model.transferMonthlyInr / chartScaleMax) * 100
                : 0;
            const isCheapest =
              model.modelId === costEstimate.cheapestOverall.modelId;

            return (
              <div key={model.modelId} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">
                    {model.modelName}
                    {isCheapest ? (
                      <span className="ml-2">
                        <StatusBadge tone="success">Lowest</StatusBadge>
                      </span>
                    ) : null}
                  </span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {formatInr(model.totalMonthlyInr)}
                  </span>
                </div>
                <div
                  className="flex h-3.5 w-full overflow-hidden rounded bg-surface-muted ring-1 ring-border-subtle"
                  role="img"
                  aria-label={`${model.modelName}: compute ${formatInr(model.computeMonthlyInr)}, storage ${formatInr(model.storageMonthlyInr)}, transfer ${formatInr(model.transferMonthlyInr)}, total ${formatInr(model.totalMonthlyInr)}`}
                >
                  {model.computeMonthlyInr > 0 ? (
                    <div
                      className="h-full bg-accent"
                      style={{ width: `${Math.max(1, computePct)}%` }}
                      title={`Compute: ${formatInr(model.computeMonthlyInr)}`}
                    />
                  ) : null}
                  {model.storageMonthlyInr > 0 ? (
                    <div
                      className="h-full bg-teal"
                      style={{ width: `${Math.max(1, storagePct)}%` }}
                      title={`Storage: ${formatInr(model.storageMonthlyInr)}`}
                    />
                  ) : null}
                  {model.transferMonthlyInr > 0 ? (
                    <div
                      className="h-full bg-amber"
                      style={{ width: `${Math.max(1, transferPct)}%` }}
                      title={`Transfer: ${formatInr(model.transferMonthlyInr)}`}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}

          {saasIsOutlier && saasModel ? (
            <div className="mt-3 rounded-lg border border-border-subtle bg-surface-muted px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">
                    SaaS (Separate scale)
                  </span>
                  <StatusBadge tone="neutral">
                    {(saasModel.totalMonthlyInr / maxInfraTotal).toFixed(1)}×
                    highest infra cost
                  </StatusBadge>
                </div>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {formatInr(saasModel.totalMonthlyInr)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-foreground-secondary">
                Compute {formatInr(saasModel.computeMonthlyInr)} + Storage{" "}
                {formatInr(saasModel.storageMonthlyInr)} + Transfer{" "}
                {formatInr(saasModel.transferMonthlyInr)}. Plotted separately so
                IaaS, PaaS, and On-premise bars remain legible.
              </p>
            </div>
          ) : null}
        </div>

        {/* Clean VM Tier Comparison Table */}
        <div className="mt-6 border-t border-border-subtle pt-5">
          <h3 className="text-xs font-semibold text-foreground">
            IaaS compute comparison by VM size (720 hours)
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-foreground-muted">
                  <th className="py-2 pr-4 font-medium">VM tier</th>
                  <th className="px-3 py-2 font-medium">Capacity</th>
                  <th className="px-3 py-2 text-right font-medium">
                    On-demand rate
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    On-demand compute
                  </th>
                  <th className="py-2 pl-3 text-right font-medium">
                    Reserved compute (40% off)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {costEstimate.iaasTierComparison.onDemandTiers.map(
                  (tier, idx) => {
                    const reservedTier =
                      costEstimate.iaasTierComparison.reservedTiers[idx];
                    return (
                      <tr key={tier.tierId}>
                        <td className="py-2.5 pr-4 font-medium text-foreground">
                          {tier.tierLabel}
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-foreground-secondary">
                          {tier.capacityRps} RPS (peak {tier.peakInstances}{" "}
                          inst)
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-foreground-secondary">
                          ₹{tier.hourlyPriceInr}/hr
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-medium tabular-nums text-foreground">
                          {formatInr(tier.monthlyComputeInr)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono font-medium tabular-nums text-foreground">
                          {reservedTier
                            ? formatInr(reservedTier.monthlyComputeInr)
                            : "—"}
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Advanced Optimization & Break-Even Cards */}
      <div className="grid gap-4 lg:grid-cols-3 print-grid-3">
        <article className="card-surface print-avoid-break rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-medium text-accent">
            Mixed Reserved + On-Demand plan
          </p>
          <h3 className="mt-1 text-base font-semibold text-foreground">
            {costEstimate.mixedPlan.reservedBaseInstances} reserved base (
            {costEstimate.mixedPlan.tierLabel})
          </h3>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(costEstimate.mixedPlan.totalMonthlyInr)}
            <span className="text-xs font-normal text-foreground-muted">
              /mo
            </span>
          </p>
          <p className="mt-2 text-xs leading-5 text-foreground-secondary">
            Reserved compute:{" "}
            <span className="font-mono tabular-nums text-foreground">
              {formatInr(costEstimate.mixedPlan.reservedComputeInr)}
            </span>{" "}
            + burst:{" "}
            <span className="font-mono tabular-nums text-foreground">
              {formatInr(costEstimate.mixedPlan.ondemandBurstComputeInr)}
            </span>
            . Saves{" "}
            <strong className="font-medium text-foreground">
              {formatInr(
                Math.max(0, costEstimate.mixedPlan.savingsVsBestSingleIaaSInr)
              )}
            </strong>{" "}
            vs single-mode IaaS.
          </p>
        </article>

        <article className="card-surface print-avoid-break rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-medium text-teal">
            On-premise break-even analysis
          </p>
          <h3 className="mt-1 text-base font-semibold text-foreground">
            {costEstimate.onPremiseBreakEven.breakEvenMonths !== null
              ? `${costEstimate.onPremiseBreakEven.breakEvenMonths} months to break even`
              : "No break-even vs cloud"}
          </h3>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(costEstimate.onPremiseBreakEven.totalCapexInr)}{" "}
            <span className="text-xs font-normal text-foreground-muted">
              CapEx
            </span>
          </p>
          <p className="mt-2 text-xs leading-5 text-foreground-secondary">
            {costEstimate.onPremiseBreakEven.summary}
          </p>
        </article>

        <article className="card-surface print-avoid-break rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-medium text-foreground-muted">
            Elasticity snapshot ({elasticity.modelLabel})
          </p>
          <h3 className="mt-1 text-base font-semibold text-foreground">
            {elasticity.underProvisionedHours.length} lag-affected{" "}
            {elasticity.underProvisionedHours.length === 1 ? "hour" : "hours"}
          </h3>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-success">
            {elasticity.scalingSavingsPercent}% saved
          </p>
          <p className="mt-2 text-xs leading-5 text-foreground-secondary">
            Fixed peak uses {elasticity.fixedPeakInstances} instances (
            {elasticity.overProvisioningWastePercent}% idle waste) vs{" "}
            {elasticity.avgRequiredInstances} avg elastic, saving{" "}
            <strong className="font-medium text-foreground">
              {formatInr(elasticity.scalingSavingsMonthlyInr)}/mo
            </strong>
            .
          </p>
        </article>
      </div>
    </div>
  );
}
