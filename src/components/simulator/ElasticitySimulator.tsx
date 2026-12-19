"use client";

import { useMemo, useState } from "react";
import { AlertCircleIcon } from "@/components/Icons";
import { MetricStrip, type MetricStripItem } from "@/components/ui/MetricStrip";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ELASTICITY_MODELS, simulateElasticity } from "@/lib/engine/elasticity";
import {
  formatHourLabel,
  validateHourTrafficValue,
} from "@/lib/validation/workload";
import { WORKLOAD_TEMPLATES } from "@/lib/workload-templates";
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

function formatInstanceOptionLabel(id: ElasticityModelId): string {
  switch (id) {
    case "iaas-small":
      return "IaaS Small — ₹4/hr (100 RPS max)";
    case "iaas-medium":
      return "IaaS Medium — ₹8/hr (200 RPS max)";
    case "iaas-large":
      return "IaaS Large — ₹16/hr (400 RPS max)";
    case "paas":
      return "PaaS — ₹6/hr (150 RPS max)";
  }
}

function formatPresetLabel(id: string): string {
  if (id === "college-erp") return "Business Hours (Office App)";
  if (id === "food-delivery") return "E-commerce App";
  return id;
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
      id: "avg-instances",
      label: "Average instances",
      value: `${simulation.avgRequiredInstances}`,
      detail: `Peak ${simulation.fixedPeakInstances} · Min ${simulation.minimumInstances} inst`,
    },
    {
      id: "lag-hours",
      label: "SLA breach hours",
      value: `${simulation.underProvisionedHours.length} / 24 hrs`,
      detail:
        simulation.underProvisionedHours.length > 0
          ? `Shortfall at ${simulation.underProvisionedHourLabels.join(", ")}`
          : "No capacity shortfall",
      tone: simulation.underProvisionedHours.length > 0 ? "danger" : "success",
    },
    {
      id: "idle-waste",
      label: "Idle waste",
      value: `${simulation.overProvisioningWastePercent}%`,
      detail: `Fixed peak idle share (${simulation.fixedPeakInstances} × 720h)`,
      tone: simulation.overProvisioningWastePercent > 0 ? "warning" : "default",
    },
    {
      id: "monthly-savings",
      label: "Monthly savings",
      value: formatInr(simulation.scalingSavingsMonthlyInr),
      detail: `${simulation.scalingSavingsPercent}% saved vs. fixed peak`,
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
    <div className="space-y-5">
      {/* Compact Controls Toolbar */}
      <section className="card-surface rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              Traffic preset
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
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
                    {formatPresetLabel(tpl.id)}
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
          </div>

          <div>
            <label
              htmlFor="elasticity-model-select"
              className="block text-xs font-semibold uppercase tracking-wide text-foreground-muted"
            >
              Instance type
            </label>
            <select
              id="elasticity-model-select"
              value={modelId}
              onChange={(e) => setModelId(e.target.value as ElasticityModelId)}
              className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground"
            >
              {ELASTICITY_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {formatInstanceOptionLabel(m.id)}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-foreground-muted">
              Auto-scales at 70% load with a 1-hour warmup delay.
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

      {/* Compact KPI Strip */}
      <MetricStrip
        items={kpiItems}
        ariaLabel="Elasticity simulation summary metrics"
      />

      {/* 24-Hour Capacity vs Demand Timeline Chart (Placed High on Page) */}
      <section className="card-surface rounded-xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              24-hour capacity vs. demand timeline
            </h2>
            <p className="text-xs text-foreground-secondary">
              Auto-scaled capacity with 1-hour warmup delay vs. fixed peak
              provisioning and demand (RPS).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-foreground-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" />
              Available instances
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-error" />
              Shortfall (1h lag)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-amber" />
              Fixed peak ({simulation.fixedPeakInstances})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-foreground" />
              Demand (RPS)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            <svg
              viewBox="0 0 720 192"
              className="h-56 w-full overflow-visible"
              role="img"
              aria-label={`24-hour instance provisioning chart showing fixed peak ${simulation.fixedPeakInstances} instances and ${simulation.underProvisionedHours.length} shortfall hours`}
            >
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

              <text
                x={chartRight + 6}
                y={chartTop + 4}
                textAnchor="start"
                className="fill-foreground-muted font-mono text-[10px]"
              >
                {Math.round(maxTrafficRps)} RPS
              </text>
              <text
                x={chartRight + 6}
                y={chartBottom + 3}
                textAnchor="start"
                className="fill-foreground-muted font-mono text-[10px]"
              >
                0 RPS
              </text>

              <line
                x1={chartLeft}
                y1={chartTop}
                x2={chartRight}
                y2={chartTop}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <line
                x1={chartLeft}
                y1={Math.round(chartTop + chartHeight / 2)}
                x2={chartRight}
                y2={Math.round(chartTop + chartHeight / 2)}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <line
                x1={chartLeft}
                y1={chartBottom}
                x2={chartRight}
                y2={chartBottom}
                stroke="#cbd5e1"
              />

              <line
                x1={chartLeft}
                y1={Math.round(
                  chartBottom -
                    (simulation.fixedPeakInstances / maxInstances) * chartHeight
                )}
                x2={chartRight}
                y2={Math.round(
                  chartBottom -
                    (simulation.fixedPeakInstances / maxInstances) * chartHeight
                )}
                stroke="#b45309"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />

              {simulation.hourlyTimeline.map((point, index) => {
                const slotX = chartLeft + index * slotWidth;
                const barWidth = Math.max(8, Math.floor((slotWidth - 8) / 2));
                const reqHeight = Math.round(
                  (point.requiredInstances / maxInstances) * chartHeight
                );
                const actHeight = Math.round(
                  (point.actualInstances / maxInstances) * chartHeight
                );
                const reqTooltip = `${point.hourLabel} Required: ${point.requiredInstances} inst (${point.rps} RPS)`;
                const actTooltip = `${point.hourLabel} Available: ${point.actualInstances} inst (${point.actualCapacityRps} RPS effective)${
                  point.isUnderProvisioned
                    ? ` — Shortfall: -${point.shortfallInstances} inst`
                    : ""
                }`;

                return (
                  <g key={point.hour}>
                    <rect
                      x={Math.round(slotX + 3)}
                      y={chartBottom - reqHeight}
                      width={barWidth}
                      height={reqHeight}
                      rx={2}
                      className="fill-slate-300"
                    >
                      <title>{reqTooltip}</title>
                    </rect>
                    <rect
                      x={Math.round(slotX + 5 + barWidth)}
                      y={chartBottom - actHeight}
                      width={barWidth}
                      height={actHeight}
                      rx={2}
                      className={
                        point.isUnderProvisioned ? "fill-error" : "fill-accent"
                      }
                    >
                      <title>{actTooltip}</title>
                    </rect>

                    {index % 2 === 0 ? (
                      <text
                        x={Math.round(slotX + barWidth + 4)}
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

      {/* Compact Scrollable Hourly Table Across All Screen Sizes */}
      <section className="card-surface overflow-hidden rounded-xl border border-border-subtle bg-surface">
        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-foreground">
            Hourly capacity &amp; shortfall schedule
          </h2>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Edit any hour&apos;s demand (RPS) inline to inspect required vs.
            available capacity under the 1-hour warmup delay.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                <th className="px-5 py-2.5 font-medium">Hour</th>
                <th className="px-3 py-2.5 font-medium">Demand (RPS)</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Required Instances
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Available Capacity
                </th>
                <th className="px-5 py-2.5 text-right font-medium">
                  Shortfall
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
                        ? "bg-amber-soft/50"
                        : "hover:bg-surface-muted/60"
                    }
                  >
                    <td className="px-5 py-2 font-mono font-medium tabular-nums text-foreground">
                      {row.hourLabel}
                    </td>
                    <td className="px-3 py-1.5">
                      <label htmlFor={`sim-hour-${row.hour}`} className="sr-only">
                        Demand RPS at {row.hourLabel}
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
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">
                      <span className="font-semibold">{row.actualInstances}</span>{" "}
                      <span className="text-foreground-muted">
                        ({row.actualCapacityRps} RPS)
                      </span>
                    </td>
                    <td className="px-5 py-2 text-right">
                      {row.isUnderProvisioned ? (
                        <StatusBadge tone="danger">
                          -{row.shortfallInstances} inst lag
                        </StatusBadge>
                      ) : (
                        <span className="font-mono text-foreground-muted">
                          —
                        </span>
                      )}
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
