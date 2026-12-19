"use client";

import { useMemo, useState } from "react";
import { AlertCircleIcon, CheckCircleIcon } from "@/components/Icons";
import { MetricStrip, type MetricStripItem } from "@/components/ui/MetricStrip";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ELASTICITY_MODELS, simulateElasticity } from "@/lib/engine/elasticity";
import {
  formatHourLabel,
  validateHourTrafficValue,
} from "@/lib/validation/workload";
import {
  SYNTHETIC_DATA_DISCLAIMER,
  WORKLOAD_TEMPLATES,
} from "@/lib/workload-templates";
import type { ElasticityModelId } from "@/types/estimate";

const INR_INT_FORMAT = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});
const INR_DEC_FORMAT = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatInr(amount: number): string {
  const formatted = Number.isInteger(amount)
    ? INR_INT_FORMAT.format(amount)
    : INR_DEC_FORMAT.format(amount);
  return `₹${formatted}`;
}

type PresetId = "college-erp" | "food-delivery" | "high-spike" | "custom";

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
  const [activePresetId, setActivePresetId] = useState<PresetId>(
    initialTraffic ? "custom" : "food-delivery"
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
  const maxTrafficRps = Math.max(...parsedCheck.values, 1);

  const applyPreset = (hours: string[], presetId: PresetId) => {
    setRawHours([...hours]);
    setActivePresetId(presetId);
  };

  const kpiItems: MetricStripItem[] = [
    {
      id: "peak-vs-avg",
      label: "Fixed peak vs avg elastic",
      value: `${simulation.fixedPeakInstances} vs ${simulation.avgRequiredInstances}`,
      detail: `Min floor ${simulation.minimumInstances} · Peak ${simulation.maxRequiredInstances} inst`,
    },
    {
      id: "lag-hours",
      label: "1-hr delay shortfall hours",
      value: `${simulation.underProvisionedHours.length} / 24 hrs`,
      detail:
        simulation.underProvisionedHours.length > 0
          ? `Lag at ${simulation.underProvisionedHourLabels.join(", ")}`
          : "No capacity shortfall",
      tone: simulation.underProvisionedHours.length > 0 ? "danger" : "success",
    },
    {
      id: "waste",
      label: "Over-provisioning waste",
      value: `${simulation.overProvisioningWastePercent}%`,
      detail: `Idle share at flat peak (${simulation.fixedPeakInstances} × 720h)`,
      tone: simulation.overProvisioningWastePercent > 0 ? "warning" : "default",
    },
    {
      id: "savings",
      label: "Monthly scaling savings",
      value: formatInr(simulation.scalingSavingsMonthlyInr),
      detail: `${simulation.scalingSavingsPercent}% saved (${formatInr(
        simulation.fixedPeakMonthlyComputeInr
      )} → ${formatInr(simulation.delayedElasticMonthlyComputeInr)})`,
      tone: simulation.scalingSavingsMonthlyInr > 0 ? "success" : "default",
    },
  ];

  // Build traffic polyline coordinates aligned to each hour slot
  const chartLeft = 40;
  const chartRight = 680;
  const chartTop = 18;
  const chartBottom = 162;
  const chartHeight = chartBottom - chartTop;
  const slotWidth = (chartRight - chartLeft) / 24;

  const trafficPoints = simulation.hourlyTimeline
    .map((point, index) => {
      const cx = Math.round(chartLeft + index * slotWidth + slotWidth / 2);
      const cy = Math.round(
        chartBottom - (point.rps / maxTrafficRps) * chartHeight
      );
      return `${cx},${cy}`;
    })
    .join(" ");

  return (
    <div className="space-y-6">
      {/* Toolbar: Presets + Model Selector */}
      <section className="card-surface rounded-xl border border-border-subtle bg-surface p-5">
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          <div>
            <p className="text-sm font-semibold text-foreground">
              1. 24-hour traffic profile
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {WORKLOAD_TEMPLATES.map((tpl) => {
                const isActive = activePresetId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => applyPreset(tpl.draft.hourlyTraffic, tpl.id)}
                    className={`min-h-11 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={activePresetId === "high-spike"}
                onClick={() => applyPreset(SPIKY_PRESET_HOURS, "high-spike")}
                className={`min-h-11 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  activePresetId === "high-spike"
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface text-foreground hover:bg-surface-muted"
                }`}
              >
                High-Spike Burst
              </button>
              {activePresetId === "custom" ? (
                <StatusBadge tone="neutral">Custom edited</StatusBadge>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-foreground-muted">
              {SYNTHETIC_DATA_DISCLAIMER}
            </p>
          </div>

          <div>
            <label
              htmlFor="elasticity-model-select"
              className="block text-sm font-semibold text-foreground"
            >
              2. Instance tier / service model
            </label>
            <select
              id="elasticity-model-select"
              value={modelId}
              onChange={(e) => setModelId(e.target.value as ElasticityModelId)}
              className="mt-2.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground"
            >
              {ELASTICITY_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {`${m.label} — ₹${m.hourlyPriceInr}/hr · ${m.capacityRps} RPS (${Math.round(
                    m.capacityRps * 0.7
                  )} RPS @ 70%)`}
                </option>
              ))}
            </select>
            <p className="mt-1.5 font-mono text-[11px] text-foreground-muted">
              max(1, ceil(RPS / (capacity × 0.70))) · 1-hr scale-up delay
            </p>
          </div>
        </div>
      </section>

      {parsedCheck.invalidHours.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-error/40 bg-error-soft p-4 text-xs font-medium text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <span>
            {parsedCheck.invalidHours.length} hourly{" "}
            {parsedCheck.invalidHours.length === 1 ? "input is" : "inputs are"}{" "}
            empty or invalid (
            {parsedCheck.invalidHours.map(formatHourLabel).join(", ")}). Update
            those values in the table below for accurate calculations.
          </span>
        </div>
      ) : null}

      {/* Compact 4-Column KPI Strip */}
      <MetricStrip
        items={kpiItems}
        ariaLabel="Elasticity simulation summary metrics"
      />

      {/* Primary 24-Hour Timeline Chart (Above Fold on Desktop) */}
      <section className="card-surface rounded-xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              24-hour capacity vs. demand timeline
            </h2>
            <p className="text-xs text-foreground-secondary">
              Available live instances (after 1h delay) compared with required
              capacity, fixed peak provisioning, and incoming RPS curve.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-foreground-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" />
              Available instances
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-error" />
              Under-provisioned (1h lag)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-amber" />
              Fixed peak ({simulation.fixedPeakInstances})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-foreground" />
              Traffic (RPS)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            <svg
              viewBox="0 0 720 192"
              className="h-56 w-full overflow-visible"
              role="img"
              aria-label={`24-hour instance provisioning chart showing fixed peak ${simulation.fixedPeakInstances} instances and ${simulation.underProvisionedHours.length} under-provisioned hours`}
            >
              {/* Left Y-axis labels (Instances) */}
              <text
                x="32"
                y={chartTop + 4}
                textAnchor="end"
                className="fill-foreground-muted font-mono text-[10px]"
              >
                {maxInstances}
              </text>
              {maxInstances > 1 ? (
                <text
                  x="32"
                  y={Math.round(chartTop + chartHeight / 2) + 3}
                  textAnchor="end"
                  className="fill-foreground-muted font-mono text-[10px]"
                >
                  {Math.ceil(maxInstances / 2)}
                </text>
              ) : null}
              <text
                x="32"
                y={chartBottom + 3}
                textAnchor="end"
                className="fill-foreground-muted font-mono text-[10px]"
              >
                0
              </text>

              {/* Right Y-axis labels (RPS) */}
              <text
                x="688"
                y={chartTop + 4}
                textAnchor="start"
                className="fill-foreground-muted font-mono text-[10px]"
              >
                {`${Math.round(maxTrafficRps)}`}
              </text>
              <text
                x="688"
                y={chartBottom + 3}
                textAnchor="start"
                className="fill-foreground-muted font-mono text-[10px]"
              >
                RPS
              </text>

              {/* Horizontal gridlines */}
              <line
                x1={chartLeft}
                y1={Math.round(chartTop + chartHeight / 2)}
                x2={chartRight}
                y2={Math.round(chartTop + chartHeight / 2)}
                stroke="currentColor"
                strokeWidth="1"
                className="text-border-subtle"
              />

              {/* Fixed Peak reference line */}
              <line
                x1={chartLeft}
                y1={chartTop}
                x2={chartRight}
                y2={chartTop}
                stroke="currentColor"
                strokeDasharray="6 4"
                strokeWidth="1.5"
                className="text-amber"
              />

              {/* Baseline */}
              <line
                x1={chartLeft}
                y1={chartBottom}
                x2={chartRight}
                y2={chartBottom}
                stroke="currentColor"
                strokeWidth="1"
                className="text-border"
              />

              {simulation.hourlyTimeline.map((point, index) => {
                const slotX = Math.round(chartLeft + index * slotWidth + 3);
                const barWidth = Math.max(12, Math.round(slotWidth - 6));
                const reqHeight = Math.max(
                  8,
                  Math.round(
                    (point.requiredInstances / maxInstances) * chartHeight
                  )
                );
                const actualHeight = Math.max(
                  8,
                  Math.round(
                    (point.actualInstances / maxInstances) * chartHeight
                  )
                );
                const reqY = chartBottom - reqHeight;
                const actualY = chartBottom - actualHeight;
                const reqTooltip = `${point.hourLabel}: Required ${point.requiredInstances} vs Available ${point.actualInstances} (Shortfall ${point.shortfallInstances})`;
                const actTooltip = `${point.hourLabel}: ${point.rps} RPS | Available ${point.actualInstances} / Required ${point.requiredInstances}`;

                return (
                  <g key={point.hour}>
                    {point.isUnderProvisioned ? (
                      <rect
                        x={slotX}
                        y={reqY}
                        width={barWidth}
                        height={reqHeight}
                        rx={3}
                        className="fill-error/15 stroke-error"
                        strokeWidth="1.2"
                      >
                        <title>{reqTooltip}</title>
                      </rect>
                    ) : null}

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
                      <title>{actTooltip}</title>
                    </rect>

                    {index % 2 === 0 ? (
                      <text
                        x={Math.round(slotX + barWidth / 2)}
                        y="182"
                        textAnchor="middle"
                        className="fill-foreground-muted font-mono text-[10px]"
                      >
                        {String(point.hour).padStart(2, "0")}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {/* Actual Traffic (RPS) overlay line */}
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={trafficPoints}
                className="text-foreground"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Editable 24-Hour RPS Table (md+) & Stacked Mobile Cards (< md) */}
      <section className="card-surface overflow-hidden rounded-xl border border-border-subtle bg-surface">
        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-foreground">
            Hour-by-hour elasticity breakdown (editable RPS)
          </h2>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Modify any hour’s request rate to see how sudden spikes trigger the
            1-hour scale-up delay.
          </p>
        </div>

        {/* Desktop / Tablet Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                <th className="px-5 py-2.5 font-medium">Hour</th>
                <th className="px-3 py-2.5 font-medium">Traffic (RPS)</th>
                <th className="px-3 py-2.5 text-right font-medium">Required</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Available (1h lag)
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Fixed peak
                </th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Elastic / hr
                </th>
                <th className="px-5 py-2.5 text-right font-medium">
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
                      row.isUnderProvisioned
                        ? "bg-error-soft/45"
                        : "hover:bg-surface-muted/60"
                    }
                  >
                    <td className="px-5 py-2 font-mono font-medium tabular-nums text-foreground">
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
                          setActivePresetId("custom");
                        }}
                        aria-invalid={cellInvalid ? "true" : "false"}
                        className={`min-h-8 w-24 rounded-md border bg-surface px-2.5 py-1 font-mono text-xs tabular-nums text-foreground ${
                          cellInvalid ? "border-error" : "border-border"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-medium tabular-nums text-foreground">
                      {row.requiredInstances}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-foreground">
                      {row.actualInstances}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground-muted">
                      {row.fixedPeakInstances}
                    </td>
                    <td className="px-3 py-2">
                      {row.isUnderProvisioned ? (
                        <StatusBadge tone="danger">
                          <AlertCircleIcon className="size-3 shrink-0" />
                          <span>Lag (-{row.shortfallInstances} inst)</span>
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="success">
                          <CheckCircleIcon className="size-3 shrink-0" />
                          <span>Covered</span>
                        </StatusBadge>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">
                      {formatInr(row.actualHourlyCostInr)}
                    </td>
                    <td className="px-5 py-2 text-right font-mono tabular-nums text-foreground-muted">
                      {formatInr(row.fixedHourlyCostInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Editable List (< md) */}
        <div className="divide-y divide-border-subtle md:hidden">
          {simulation.hourlyTimeline.map((row) => {
            const cellCheck = validateHourTrafficValue(
              rawHours[row.hour] ?? ""
            );
            const cellInvalid = cellCheck.error !== undefined;

            return (
              <div
                key={row.hour}
                className={`space-y-2 p-4 ${
                  row.isUnderProvisioned ? "bg-error-soft/40" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                    {row.hourLabel}
                  </span>
                  {row.isUnderProvisioned ? (
                    <StatusBadge tone="danger">
                      Lag (-{row.shortfallInstances} inst)
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="success">Covered</StatusBadge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label
                      htmlFor={`sim-mobile-hour-${row.hour}`}
                      className="block text-[11px] text-foreground-muted"
                    >
                      Traffic (RPS)
                    </label>
                    <input
                      id={`sim-mobile-hour-${row.hour}`}
                      type="text"
                      inputMode="decimal"
                      value={rawHours[row.hour] ?? ""}
                      onChange={(e) => {
                        const next = [...rawHours];
                        next[row.hour] = e.target.value;
                        setRawHours(next);
                        setActivePresetId("custom");
                      }}
                      aria-invalid={cellInvalid ? "true" : "false"}
                      className={`mt-1 min-h-10 w-full rounded-md border bg-surface px-2.5 py-1.5 font-mono text-base tabular-nums text-foreground ${
                        cellInvalid ? "border-error" : "border-border"
                      }`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-border-subtle bg-surface-muted p-2">
                    <div>
                      <p className="text-[10px] text-foreground-muted">Req</p>
                      <p className="font-mono font-semibold tabular-nums text-foreground">
                        {row.requiredInstances}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-foreground-muted">Live</p>
                      <p className="font-mono font-semibold tabular-nums text-foreground">
                        {row.actualInstances}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-foreground-muted">
                        Elastic
                      </p>
                      <p className="font-mono tabular-nums text-foreground">
                        {formatInr(row.actualHourlyCostInr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-foreground-muted">Fixed</p>
                      <p className="font-mono tabular-nums text-foreground-muted">
                        {formatInr(row.fixedHourlyCostInr)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
