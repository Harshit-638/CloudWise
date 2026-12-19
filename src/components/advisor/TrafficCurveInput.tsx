"use client";

import { AlertCircleIcon } from "@/components/Icons";
import {
  formatHourLabel,
  validateHourTrafficValue,
  WORKLOAD_LIMITS,
} from "@/lib/validation/workload";

interface TrafficCurveInputProps {
  values: string[];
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

  return (
    <fieldset
      aria-describedby={
        sectionError
          ? "traffic-curve-error traffic-curve-help"
          : "traffic-curve-help"
      }
      className="space-y-4 rounded-xl border border-border-subtle bg-surface-muted p-4 sm:p-5"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <legend className="text-sm font-semibold text-foreground">
            24-hour traffic curve (requests per second){" "}
            <span className="text-error" aria-hidden="true">
              *
            </span>
          </legend>
          <p
            id="traffic-curve-help"
            className="mt-0.5 text-xs text-foreground-secondary"
          >
            Enter all 24 hourly values from 00:00 to 23:00 (decimals allowed,
            minimum 0).
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAllHours}
          className="min-h-11 self-start rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted sm:min-h-9 sm:py-1.5 sm:self-auto"
        >
          Clear 24 hours
        </button>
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

      {/* Live 24-Hour Traffic Preview Chart */}
      <div className="rounded-lg border border-border-subtle bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            Traffic curve preview
          </span>
          <div className="flex flex-wrap items-center gap-4 text-foreground-muted">
            <span>
              Valid:{" "}
              <strong className="font-mono font-medium tabular-nums text-foreground">
                {validPoints.length}/24
              </strong>
            </span>
            <span>
              Peak:{" "}
              <strong className="font-mono font-medium tabular-nums text-foreground">
                {peakRps !== null ? `${peakRps.toFixed(1)} RPS` : "—"}
              </strong>
            </span>
            <span>
              Mean:{" "}
              <strong className="font-mono font-medium tabular-nums text-foreground">
                {avgRps !== null ? `${avgRps.toFixed(1)} RPS` : "—"}
              </strong>
            </span>
          </div>
        </div>

        {validPoints.length === 0 ? (
          <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-border-subtle bg-surface-muted px-4 text-center text-xs text-foreground-muted">
            Enter hourly values below or pick a template above to preview the
            24-hour curve.
          </div>
        ) : (
          <div className="space-y-1.5">
            <svg
              viewBox="0 0 520 112"
              className="h-28 w-full overflow-visible"
              role="img"
              aria-label={`24-hour traffic preview bar chart with ${validPoints.length} valid hours entered and peak ${peakRps?.toFixed(1)} requests per second`}
            >
              {/* Y-axis reference labels */}
              <text
                x="0"
                y="14"
                className="fill-foreground-muted font-mono text-[9px]"
              >
                {maxRps.toFixed(0)}
              </text>
              <text
                x="0"
                y="98"
                className="fill-foreground-muted font-mono text-[9px]"
              >
                0
              </text>
              <line
                x1="36"
                y1="10"
                x2="520"
                y2="10"
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-border-subtle"
                strokeWidth="1"
              />
              <line
                x1="36"
                y1="100"
                x2="520"
                y2="100"
                stroke="currentColor"
                className="text-border"
                strokeWidth="1"
              />
              {parsedPreview.map((value, hour) => {
                const slot = (520 - 36) / 24;
                const x = 36 + hour * slot + 2;
                const width = Math.max(8, slot - 4);
                if (value === null) {
                  return (
                    <rect
                      key={hour}
                      x={x}
                      y={96}
                      width={width}
                      height={4}
                      rx={1}
                      className="fill-border"
                    />
                  );
                }
                const barHeight = Math.max(
                  4,
                  Math.round((value / maxRps) * 88)
                );
                const y = 100 - barHeight;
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
                    <title>
                      {formatHourLabel(hour)}: {value} RPS
                    </title>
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

      {/* 24-Hour Visible Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: WORKLOAD_LIMITS.hoursCount }, (_, hour) => {
          const inputId = `traffic-hour-${String(hour).padStart(2, "0")}`;
          const errorId = `${inputId}-error`;
          const rawValue = values[hour] ?? "";
          const error = hourlyErrors[hour];
          const showError =
            Boolean(error) && Boolean(touchedHours[hour] || submitAttempted);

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
                <span className="text-[11px] text-foreground-muted">RPS</span>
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
    </fieldset>
  );
}
