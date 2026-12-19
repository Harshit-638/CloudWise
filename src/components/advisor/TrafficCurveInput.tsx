"use client";

import { AlertCircleIcon, ChevronDownIcon } from "@/components/Icons";
import {
  formatHourLabel,
  validateHourTrafficValue,
  WORKLOAD_LIMITS,
} from "@/lib/validation/workload";

export type TrafficShapeId =
  | "steady"
  | "business-hours"
  | "evening-peak"
  | "custom";

export const TRAFFIC_SHAPES: readonly {
  id: TrafficShapeId;
  label: string;
  description: string;
  hours?: readonly string[];
}[] = [
  {
    id: "steady",
    label: "Steady",
    description: "Consistent 25 RPS baseline across all 24 hours.",
    hours: Array.from({ length: 24 }, () => "25"),
  },
  {
    id: "business-hours",
    label: "Business Hours",
    description: "Daytime office ramp peaking near 50 RPS midday.",
    hours: [
      "3",
      "2",
      "2",
      "2",
      "3",
      "6",
      "14",
      "28",
      "42",
      "48",
      "50",
      "46",
      "38",
      "44",
      "48",
      "42",
      "32",
      "20",
      "12",
      "8",
      "6",
      "5",
      "4",
      "3",
    ],
  },
  {
    id: "evening-peak",
    label: "Evening Peak",
    description: "Storefront pattern rising to 110 RPS in evening hours.",
    hours: [
      "12",
      "8",
      "5",
      "4",
      "4",
      "6",
      "10",
      "18",
      "26",
      "32",
      "38",
      "52",
      "65",
      "55",
      "42",
      "36",
      "44",
      "68",
      "92",
      "110",
      "96",
      "68",
      "36",
      "18",
    ],
  },
  {
    id: "custom",
    label: "Custom 24-hour",
    description: "Define exact requests per second for each hour.",
  },
];

interface TrafficCurveInputProps {
  values: string[];
  selectedShape: TrafficShapeId;
  customOpen: boolean;
  onSelectShape: (shape: TrafficShapeId) => void;
  onToggleCustom: () => void;
  hourlyErrors: Record<number, string>;
  sectionError?: string;
  submitAttempted: boolean;
  touchedHours: Record<number, boolean>;
  onHourChange: (hour: number, value: string) => void;
  onHourBlur: (hour: number) => void;
  onClearAllHours: () => void;
}

export function TrafficCurveInput({
  values,
  selectedShape,
  customOpen,
  onSelectShape,
  onToggleCustom,
  hourlyErrors,
  sectionError,
  submitAttempted,
  touchedHours,
  onHourChange,
  onHourBlur,
  onClearAllHours,
}: TrafficCurveInputProps) {
  const parsedPreview = Array.from(
    { length: WORKLOAD_LIMITS.hoursCount },
    (_, hour) => {
      const check = validateHourTrafficValue(values[hour] ?? "");
      return check.error === undefined && check.value !== undefined
        ? check.value
        : null;
    }
  );

  const validPoints = parsedPreview.filter((v): v is number => v !== null);
  const maxRps = validPoints.length > 0 ? Math.max(...validPoints, 1) : 1;
  const peakRps = validPoints.length > 0 ? Math.max(...validPoints) : null;
  const avgRps =
    validPoints.length > 0
      ? validPoints.reduce((acc, v) => acc + v, 0) / validPoints.length
      : null;

  const hasAnyHourError = Object.keys(hourlyErrors).length > 0;
  const isPanelExpanded =
    selectedShape === "custom" || customOpen || (submitAttempted && hasAnyHourError);

  return (
    <fieldset
      aria-describedby={
        sectionError
          ? "traffic-curve-error traffic-curve-help"
          : "traffic-curve-help"
      }
      className="space-y-4 rounded-xl border border-border-subtle bg-surface-muted p-4 sm:p-5"
    >
      <div>
        <legend className="text-sm font-medium text-foreground">
          Traffic shape (requests per second){" "}
          <span className="text-error" aria-hidden="true">
            *
          </span>
        </legend>
        <p
          id="traffic-curve-help"
          className="mt-0.5 text-xs text-foreground-secondary"
        >
          Choose a preset 24-hour pattern or customize every hour individually.
        </p>
      </div>

      {/* 4 Traffic Shape Pills */}
      <div
        role="group"
        aria-label="Traffic shape presets"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {TRAFFIC_SHAPES.map((shape) => {
          const isActive = selectedShape === shape.id;
          return (
            <button
              key={shape.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectShape(shape.id)}
              className={`flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors ${
                isActive
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface text-foreground hover:bg-surface-muted"
              }`}
            >
              <span className="text-xs font-semibold">{shape.label}</span>
              <span className="mt-0.5 line-clamp-1 text-[11px] text-foreground-muted">
                {shape.id === "custom" ? "Edit all 24h" : shape.hours ? `Peak ${Math.max(...shape.hours.map(Number))} RPS` : ""}
              </span>
            </button>
          );
        })}
      </div>

      {sectionError ? (
        <div
          id="traffic-curve-error"
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error/30 bg-error-soft px-3 py-2 text-xs font-medium text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <span>{sectionError}</span>
        </div>
      ) : null}

      {/* Live 24-Hour Preview Chart */}
      <div className="rounded-lg border border-border-subtle bg-surface p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            24-hour demand preview ({validPoints.length}/24 hours)
          </span>
          <span className="font-mono tabular-nums text-foreground-muted">
            {peakRps !== null && avgRps !== null
              ? `Peak ${peakRps} RPS · Avg ${avgRps.toFixed(1)} RPS`
              : "No valid hours entered"}
          </span>
        </div>

        {validPoints.length === 0 ? (
          <p className="py-5 text-center text-xs text-foreground-muted">
            Select a traffic shape or expand Fine-tune hourly traffic to plot
            the 24-hour curve.
          </p>
        ) : (
          <div className="space-y-1">
            <svg
              viewBox="0 0 516 106"
              className="h-24 w-full overflow-visible"
              role="img"
              aria-label="24-hour traffic curve preview in requests per second"
            >
              <text
                x="30"
                y="12"
                textAnchor="end"
                className="fill-foreground-muted font-mono text-[9px]"
              >
                {maxRps}
              </text>
              <text
                x="30"
                y="54"
                textAnchor="end"
                className="fill-foreground-muted font-mono text-[9px]"
              >
                {Math.round(maxRps / 2)}
              </text>
              <text
                x="30"
                y="98"
                textAnchor="end"
                className="fill-foreground-muted font-mono text-[9px]"
              >
                0
              </text>

              <line
                x1="36"
                y1="9"
                x2="516"
                y2="9"
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <line
                x1="36"
                y1="52"
                x2="516"
                y2="52"
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <line x1="36" y1="98" x2="516" y2="98" stroke="#cbd5e1" />

              {parsedPreview.map((value, hour) => {
                const slot = 480 / 24;
                const width = slot - 4;
                const x = 36 + hour * slot + 2;
                if (value === null) {
                  return (
                    <rect
                      key={hour}
                      x={x}
                      y={92}
                      width={width}
                      height={6}
                      rx={1.5}
                      className="fill-border"
                    >
                      <title>{`${formatHourLabel(hour)}: missing or invalid`}</title>
                    </rect>
                  );
                }
                const barHeight = Math.max(
                  value > 0 ? 4 : 1.5,
                  Math.round((value / maxRps) * 86)
                );
                const y = 98 - barHeight;
                return (
                  <rect
                    key={hour}
                    x={x}
                    y={y}
                    width={width}
                    height={barHeight}
                    rx={2}
                    className="fill-accent"
                  >
                    <title>{`${formatHourLabel(hour)}: ${value} RPS`}</title>
                  </rect>
                );
              })}
            </svg>
            <div className="flex justify-between ps-9 font-mono text-[10px] text-foreground-muted">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:00</span>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Toggle for Custom 24-Hour Inputs */}
      <div className="space-y-3">
        <button
          type="button"
          aria-expanded={isPanelExpanded}
          aria-controls="fine-tune-hourly-panel"
          onClick={onToggleCustom}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
        >
          <span>Fine-tune hourly traffic</span>
          <ChevronDownIcon
            className={`size-4 transition-transform ${
              isPanelExpanded ? "rotate-180" : ""
            }`}
          />
        </button>

        {isPanelExpanded ? (
          <div id="fine-tune-hourly-panel" className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-foreground-secondary">
                Edit individual hourly demand values (00:00 to 23:00, RPS).
              </p>
              <button
                type="button"
                onClick={onClearAllHours}
                className="min-h-11 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted sm:min-h-9 sm:py-1.5"
              >
                Clear 24 hours
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {Array.from({ length: WORKLOAD_LIMITS.hoursCount }, (_, hour) => {
                const inputId = `traffic-hour-${String(hour).padStart(2, "0")}`;
                const errorId = `${inputId}-error`;
                const rawValue = values[hour] ?? "";
                const error = hourlyErrors[hour];
                const showError =
                  Boolean(error) &&
                  Boolean(touchedHours[hour] || submitAttempted);

                return (
                  <div
                    key={hour}
                    className={`rounded-lg border p-2 transition-colors ${
                      showError
                        ? "border-error bg-error-soft/50"
                        : "border-border-subtle bg-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <label
                        htmlFor={inputId}
                        className="font-mono text-xs font-medium text-foreground"
                      >
                        {formatHourLabel(hour)}
                      </label>
                      <span className="text-[11px] text-foreground-muted">
                        RPS
                      </span>
                    </div>

                    <input
                      id={inputId}
                      name={inputId}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={rawValue}
                      onChange={(e) => onHourChange(hour, e.target.value)}
                      onBlur={() => onHourBlur(hour)}
                      aria-invalid={showError ? "true" : "false"}
                      aria-describedby={showError ? errorId : undefined}
                      placeholder="0.0"
                      className={`mt-1 min-h-11 w-full rounded-md border bg-surface px-2.5 py-1 font-mono text-base tabular-nums text-foreground placeholder:text-foreground-muted/60 sm:text-sm ${
                        showError ? "border-error" : "border-border"
                      }`}
                    />

                    {showError ? (
                      <p
                        id={errorId}
                        className="mt-1 flex items-center gap-1 text-[11px] font-medium text-error"
                      >
                        <AlertCircleIcon className="size-3 shrink-0" />
                        <span>{error}</span>
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </fieldset>
  );
}
