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
        sectionError ? "traffic-curve-error traffic-curve-help" : "traffic-curve-help"
      }
      className="space-y-4 rounded-xl border border-border-subtle bg-surface-muted/40 p-4 sm:p-5"
    >
      <legend className="px-1 text-sm font-bold text-foreground">
        24-Hour Traffic Curve (Requests per Second){" "}
        <span className="text-error" aria-hidden="true">
          *
        </span>
      </legend>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p
          id="traffic-curve-help"
          className="text-xs leading-5 text-foreground-muted"
        >
          Enter all 24 hourly values from 00:00 to 23:00 (decimals allowed, e.g.{" "}
          <span className="font-mono">12.5</span>; minimum <span className="font-mono">0</span>).
        </p>

        <button
          type="button"
          onClick={onClearAllHours}
          className="self-start rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted sm:self-auto"
        >
          Clear 24 hours
        </button>
      </div>

      {sectionError ? (
        <div
          id="traffic-curve-error"
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error/40 bg-error-soft px-3 py-2 text-xs font-medium text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <span>{sectionError}</span>
        </div>
      ) : null}

      {/* Live 24-Hour Traffic Preview Chart */}
      <div className="card-surface rounded-xl border border-border-subtle bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-foreground">
            Live 24-Hour Traffic Preview
          </span>
          <div className="flex flex-wrap items-center gap-4 text-foreground-muted">
            <span>
              Valid hours:{" "}
              <strong className="font-mono text-foreground">
                {validPoints.length}/24
              </strong>
            </span>
            <span>
              Peak:{" "}
              <strong className="font-mono text-foreground">
                {peakRps !== null ? `${peakRps.toFixed(1)} RPS` : "—"}
              </strong>
            </span>
            <span>
              Mean:{" "}
              <strong className="font-mono text-foreground">
                {avgRps !== null ? `${avgRps.toFixed(1)} RPS` : "—"}
              </strong>
            </span>
          </div>
        </div>

        {validPoints.length === 0 ? (
          <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-border-subtle bg-surface-muted/50 px-4 text-center text-xs text-foreground-muted">
            Enter hourly traffic values below or select a workload template to preview the 24-hour curve.
          </div>
        ) : (
          <div className="space-y-1.5">
            <svg
              viewBox="0 0 480 112"
              className="h-28 w-full overflow-visible"
              role="img"
              aria-label={`24-hour traffic preview bar chart with ${validPoints.length} valid hours entered and peak ${peakRps?.toFixed(1)} requests per second`}
            >
              <line
                x1="0"
                y1="100"
                x2="480"
                y2="100"
                stroke="currentColor"
                className="text-border-subtle"
                strokeWidth="1"
              />
              {parsedPreview.map((value, hour) => {
                const x = hour * 20 + 2;
                const width = 16;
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
                  Math.round((value / maxRps) * 92)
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
                    className="fill-accent/85"
                  >
                    <title>
                      {formatHourLabel(hour)}: {value} RPS
                    </title>
                  </rect>
                );
              })}
            </svg>
            <div className="flex justify-between font-mono text-[10px] text-foreground-muted">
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
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: WORKLOAD_LIMITS.hoursCount }, (_, hour) => {
          const inputId = `traffic-hour-${String(hour).padStart(2, "0")}`;
          const errorId = `${inputId}-error`;
          const rawValue = values[hour] ?? "";
          const error = hourlyErrors[hour];
          const showError = Boolean(error) && Boolean(touchedHours[hour] || submitAttempted);

          return (
            <div
              key={hour}
              className={`rounded-lg border p-2.5 transition-colors ${
                showError
                  ? "border-error bg-error-soft/50"
                  : "border-border-subtle bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <label
                  htmlFor={inputId}
                  className="font-mono text-xs font-semibold text-foreground"
                >
                  {formatHourLabel(hour)}
                </label>
                <span className="text-[10px] text-foreground-muted">RPS</span>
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
                className={`mt-1.5 min-h-10 w-full rounded-md border bg-surface px-2.5 py-1.5 font-mono text-base text-foreground placeholder:text-foreground-muted/60 sm:text-sm ${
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
