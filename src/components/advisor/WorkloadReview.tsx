import { CheckCircleIcon } from "@/components/Icons";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatHourLabel } from "@/lib/validation/workload";
import type { WorkloadInput } from "@/types/workload";

interface WorkloadReviewProps {
  workload: WorkloadInput;
  templateOriginLabel: string | null;
}

export function WorkloadReview({
  workload,
  templateOriginLabel,
}: WorkloadReviewProps) {
  const peakRps = Math.max(...workload.hourlyTraffic);
  const minRps = Math.min(...workload.hourlyTraffic);
  const meanRps =
    workload.hourlyTraffic.reduce((sum, val) => sum + val, 0) /
    workload.hourlyTraffic.length;

  return (
    <section
      aria-labelledby="validated-review-heading"
      className="card-surface space-y-5 rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-success" />
          <div>
            <h2
              id="validated-review-heading"
              className="text-sm font-semibold text-foreground"
            >
              Validated workload specification
            </h2>
            <p className="text-xs text-foreground-secondary">
              Inputs used for the 720-hour calculation and elasticity summary.
            </p>
          </div>
        </div>
        {templateOriginLabel ? (
          <StatusBadge tone="neutral">{templateOriginLabel}</StatusBadge>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <dt className="text-xs text-foreground-muted">Workload</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-foreground">
            {workload.workloadName}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">Users</dt>
          <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-foreground">
            {workload.users.toLocaleString("en-IN")}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">Storage</dt>
          <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-foreground">
            {workload.storageGB} GB
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">Transfer</dt>
          <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-foreground">
            {workload.monthlyDataTransferGB} GB/mo
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">OS control</dt>
          <dd className="mt-0.5 text-sm font-medium text-foreground">
            {workload.needsOSControl ? "Yes" : "No"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">On-premises residency</dt>
          <dd className="mt-0.5 text-sm font-medium text-foreground">
            {workload.mustStayOnCampus ? "Yes" : "No"}
          </dd>
        </div>
      </dl>

      <div className="space-y-2.5 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <h3 className="font-semibold text-foreground">
            24-hour RPS profile
          </h3>
          <p className="font-mono tabular-nums text-foreground-muted">
            Min {minRps} · Mean {meanRps.toFixed(2)} · Peak {peakRps} RPS
          </p>
        </div>

        <div className="print-avoid-break grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
          {workload.hourlyTraffic.map((rps, hour) => (
            <div
              key={hour}
              className="rounded-md border border-border-subtle bg-surface-muted px-2 py-1.5 text-center"
            >
              <p className="font-mono text-[10px] text-foreground-muted">
                {formatHourLabel(hour)}
              </p>
              <p className="font-mono text-xs font-medium tabular-nums text-foreground">
                {rps}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
