"use client";

import { useMemo, useState } from "react";
import { AlertCircleIcon, CheckCircleIcon } from "@/components/Icons";
import { ELASTICITY_MODELS, simulateElasticity } from "@/lib/engine/elasticity";
import { formatHourLabel, validateHourTrafficValue } from "@/lib/validation/workload";
import {
  SYNTHETIC_DATA_DISCLAIMER,
  WORKLOAD_TEMPLATES,
} from "@/lib/workload-templates";
import type { ElasticityModelId } from "@/types/estimate";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

const SPIKY_PRESET_HOURS = [
  "10",
  "8",
  "6",
  "5",
  "5",
  "12",
  "28",
  "75",
  "135",
  "160",
  "145",
  "90",
  "195",
  "230",
  "140",
  "80",
  "65",
  "95",
  "180",
  "240",
  "210",
  "115",
  "45",
  "18",
];

export function ElasticitySimulator({
  initialTraffic,
  initialModelId = "iaas-small",
}: {
  initialTraffic?: number[];
  initialModelId?: ElasticityModelId;
}) {
  const defaultHours = initialTraffic
    ? initialTraffic.map((n) => String(n))
    : [...WORKLOAD_TEMPLATES[1].draft.hourlyTraffic];

  const [rawHours, setRawHours] = useState<string[]>(defaultHours);
  const [modelId, setModelId] = useState<ElasticityModelId>(initialModelId);
  const [activePresetLabel, setActivePresetLabel] = useState<string>(
    initialTraffic ? "Loaded Workload" : "Food Delivery (Synthetic)"
  );

  const parsedCheck = useMemo(() => {
    const values: number[] = [];
    const invalidHours: number[] = [];
    for (let h = 0; h < 24; h++) {
      const res = validateHourTrafficValue(rawHours[h] ?? "");
      if (res.error !== undefined || res.value === undefined) {
        invalidHours.push(h);
        values.push(0);
      } else {
        values.push(res.value);
      }
    }
    return { values, invalidHours };
  }, [rawHours]);

  const simulation = useMemo(
    () => simulateElasticity(parsedCheck.values, modelId),
    [parsedCheck.values, modelId]
  );

  const maxInstances = Math.max(simulation.fixedPeakInstances, 1);

  const applyPreset = (hours: string[], label: string) => {
    setRawHours([...hours]);
    setActivePresetLabel(label);
  };

  return (
    <div className="space-y-6">
      {/* Controls & Preset Selection */}
      <section className="card-surface rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              1. Choose a 24-Hour Traffic Profile (Synthetic Samples)
            </h2>
            <p className="mt-1 text-xs text-foreground-muted">
              Switch presets or edit any individual hour below to observe how
              the 1-hour scale-up delay affects capacity.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {WORKLOAD_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    applyPreset(
                      tpl.draft.hourlyTraffic,
                      `${tpl.name} (Synthetic)`
                    )
                  }
                  className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted"
                >
                  {tpl.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  applyPreset(SPIKY_PRESET_HOURS, "High-Spike Burst (Synthetic)")
                }
                className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted"
              >
                High-Spike Burst
              </button>
            </div>
            <p className="mt-2.5 text-[11px] text-foreground-muted">
              Active profile:{" "}
              <strong className="text-foreground">{activePresetLabel}</strong> ·{" "}
              {SYNTHETIC_DATA_DISCLAIMER}
            </p>
          </div>

          <div>
            <label
              htmlFor="elasticity-model-select"
              className="block text-sm font-bold text-foreground"
            >
              2. Select Instance Tier / Service Model
            </label>
            <p className="mt-1 text-xs text-foreground-muted">
              Official formula: max(1, ceil(RPS / (capacity × 70%)))
            </p>
            <select
              id="elasticity-model-select"
              value={modelId}
              onChange={(e) => setModelId(e.target.value as ElasticityModelId)}
              className="mt-3 min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground"
            >
              {ELASTICITY_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} — ₹{m.hourlyPriceInr}/hr · {m.capacityRps} RPS (
                  {Math.round(m.capacityRps * 0.7)} RPS @ 70%)
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {parsedCheck.invalidHours.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-error/40 bg-error-soft p-4 text-xs font-medium text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <span>
            {parsedCheck.invalidHours.length} hourly{" "}
            {parsedCheck.invalidHours.length === 1 ? "input is" : "inputs are"}{" "}
            empty or invalid (
            {parsedCheck.invalidHours.map(formatHourLabel).join(", ")}). Fix
            those cells in the 24-hour editor below for exact metrics.
          </span>
        </div>
      ) : null}

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="card-surface rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
            Fixed Peak vs Avg Elastic
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {simulation.fixedPeakInstances} vs {simulation.avgRequiredInstances}{" "}
            <span className="text-sm font-normal text-foreground-muted">
              inst
            </span>
          </p>
          <p className="mt-1.5 text-xs text-foreground-muted">
            Min floor: {simulation.minimumInstances} · Peak:{" "}
            {simulation.maxRequiredInstances} instances
          </p>
        </article>

        <article className="card-surface rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
            1-Hr Delay Shortfall Hours
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-bold ${
              simulation.underProvisionedHours.length > 0
                ? "text-error"
                : "text-success"
            }`}
          >
            {simulation.underProvisionedHours.length} / 24 hrs
          </p>
          <p className="mt-1.5 text-xs text-foreground-muted">
            {simulation.underProvisionedHours.length > 0
              ? `Lag hours: ${simulation.underProvisionedHourLabels.join(", ")}`
              : "No capacity lag detected on this curve."}
          </p>
        </article>

        <article className="card-surface rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
            Over-Provisioning Waste
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber">
            {simulation.overProvisioningWastePercent}%
          </p>
          <p className="mt-1.5 text-xs text-foreground-muted">
            Idle capacity paid if provisioned flat at peak (
            {simulation.fixedPeakInstances} instances × 720h)
          </p>
        </article>

        <article className="card-surface rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
            Monthly Scaling Savings
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-success">
            {formatInr(simulation.scalingSavingsMonthlyInr)}
          </p>
          <p className="mt-1.5 text-xs text-foreground-muted">
            {simulation.scalingSavingsPercent}% saved vs Fixed Peak (
            {formatInr(simulation.fixedPeakMonthlyComputeInr)} →{" "}
            {formatInr(simulation.delayedElasticMonthlyComputeInr)})
          </p>
        </article>
      </div>

      {/* Visual Chart: Required vs Actual (1-hr delay) vs Fixed Peak */}
      <section className="card-surface rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">
              24-Hour Instance Provisioning Timeline
            </h2>
            <p className="text-xs text-foreground-muted">
              Comparing fixed peak provisioning, required instances, and actual
              live instances after the 1-hour scale-up delay.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" />
              Actual Provisioned
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-error" />
              Under-Provisioned (1h lag)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-amber" />
              Fixed Peak ({simulation.fixedPeakInstances})
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[540px]">
            <svg
              viewBox="0 0 720 180"
              className="h-48 w-full overflow-visible"
              role="img"
              aria-label={`24-hour instance provisioning chart showing fixed peak ${simulation.fixedPeakInstances} instances and ${simulation.underProvisionedHours.length} under-provisioned hours`}
            >
              {/* Fixed Peak reference line */}
              <line
                x1="0"
                y1="14"
                x2="720"
                y2="14"
                stroke="currentColor"
                strokeDasharray="6 4"
                strokeWidth="1.5"
                className="text-amber"
              />
              {/* Baseline */}
              <line
                x1="0"
                y1="154"
                x2="720"
                y2="154"
                stroke="currentColor"
                strokeWidth="1"
                className="text-border"
              />

              {simulation.hourlyTimeline.map((point, index) => {
                const slotX = index * 30 + 4;
                const barWidth = 22;
                const reqHeight = Math.max(
                  8,
                  Math.round((point.requiredInstances / maxInstances) * 140)
                );
                const actualHeight = Math.max(
                  8,
                  Math.round((point.actualInstances / maxInstances) * 140)
                );
                const reqY = 154 - reqHeight;
                const actualY = 154 - actualHeight;

                return (
                  <g key={point.hour}>
                    {/* Required outline bar when higher than actual */}
                    {point.isUnderProvisioned ? (
                      <rect
                        x={slotX}
                        y={reqY}
                        width={barWidth}
                        height={reqHeight}
                        rx={3}
                        className="fill-error/20 stroke-error"
                        strokeWidth="1.2"
                      >
                        <title>
                          {point.hourLabel}: Required {point.requiredInstances}{" "}
                          vs Actual {point.actualInstances} (Shortfall:{" "}
                          {point.shortfallInstances})
                        </title>
                      </rect>
                    ) : null}

                    {/* Actual provisioned bar */}
                    <rect
                      x={slotX}
                      y={actualY}
                      width={barWidth}
                      height={actualHeight}
                      rx={3}
                      className={
                        point.isUnderProvisioned ? "fill-error" : "fill-accent"
                      }
                    >
                      <title>
                        {point.hourLabel}: {point.rps} RPS · Actual{" "}
                        {point.actualInstances} / Required{" "}
                        {point.requiredInstances}
                      </title>
                    </rect>

                    {/* Hour label every 2 hours */}
                    {index % 2 === 0 ? (
                      <text
                        x={slotX + barWidth / 2}
                        y="172"
                        textAnchor="middle"
                        className="fill-foreground-muted font-mono text-[10px]"
                      >
                        {String(point.hour).padStart(2, "0")}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </section>

      {/* Editable 24-Hour RPS + Full Elasticity Table */}
      <section className="card-surface rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-foreground">
            Hour-by-Hour Elasticity Breakdown (Editable RPS)
          </h2>
          <p className="text-xs text-foreground-muted">
            Edit any hour’s RPS directly to test how sudden traffic jumps trigger
            the 1-hour scale-up delay.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border text-foreground-muted">
                <th className="py-2.5 pr-3 font-semibold">Hour</th>
                <th className="px-3 py-2.5 font-semibold">Traffic (RPS)</th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  Required Inst
                </th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  Actual Inst (1h delay)
                </th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  Fixed Peak
                </th>
                <th className="px-3 py-2.5 font-semibold">Capacity Status</th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  Elastic / hr
                </th>
                <th className="py-2.5 pl-3 text-right font-semibold">
                  Fixed / hr
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {simulation.hourlyTimeline.map((row) => {
                const cellCheck = validateHourTrafficValue(
                  rawHours[row.hour] ?? ""
                );
                const cellInvalid = cellCheck.error !== undefined;

                return (
                  <tr
                    key={row.hour}
                    className={
                      row.isUnderProvisioned ? "bg-error-soft/35" : undefined
                    }
                  >
                    <td className="py-2 pr-3 font-mono font-semibold text-foreground">
                      {row.hourLabel}
                    </td>
                    <td className="px-3 py-1.5">
                      <label htmlFor={`sim-hour-${row.hour}`} className="sr-only">
                        Traffic RPS at {row.hourLabel}
                      </label>
                      <input
                        id={`sim-hour-${row.hour}`}
                        type="text"
                        inputMode="decimal"
                        value={rawHours[row.hour] ?? ""}
                        onChange={(e) => {
                          const next = [...rawHours];
                          next[row.hour] = e.target.value;
                          setRawHours(next);
                          setActivePresetLabel("Custom Edited Curve");
                        }}
                        aria-invalid={cellInvalid ? "true" : "false"}
                        className={`w-24 rounded-md border bg-surface px-2 py-1 font-mono text-xs text-foreground ${
                          cellInvalid ? "border-error" : "border-border"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-foreground">
                      {row.requiredInstances}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-foreground">
                      {row.actualInstances}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-foreground-muted">
                      {row.fixedPeakInstances}
                    </td>
                    <td className="px-3 py-2">
                      {row.isUnderProvisioned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-error-soft px-2 py-0.5 font-medium text-error">
                          <AlertCircleIcon className="size-3 shrink-0" />
                          <span>
                            Under-provisioned (-{row.shortfallInstances} inst)
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-medium text-success">
                          <CheckCircleIcon className="size-3 shrink-0" />
                          <span>Covered</span>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-foreground">
                      {formatInr(row.actualHourlyCostInr)}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono text-foreground-muted">
                      {formatInr(row.fixedHourlyCostInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
