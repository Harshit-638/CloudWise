import { CheckCircleIcon } from "@/components/Icons";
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
      className="card-surface space-y-6 rounded-2xl border border-success/40 bg-surface p-6 sm:p-8"
    >
      <div className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success-soft p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-success" />
          <div>
            <h2
              id="validated-review-heading"
              className="text-base font-bold text-success"
            >
              Workload input validated successfully
            </h2>
            <p className="mt-1 text-xs leading-5 text-foreground">
              In-memory preview only — this scenario has{" "}
              <strong>not</strong> been saved to a database, and cloud cost
              calculations or service recommendations are not computed yet.
            </p>
          </div>
        </div>
        {templateOriginLabel ? (
          <span className="shrink-0 self-start rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground-muted">
            {templateOriginLabel}
          </span>
        ) : null}
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <dt className="text-xs font-medium text-foreground-muted">
            Workload Name
          </dt>
          <dd className="mt-1 text-sm font-bold text-foreground">
            {workload.workloadName}
          </dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <dt className="text-xs font-medium text-foreground-muted">
            Number of Users
          </dt>
          <dd className="mt-1 font-mono text-sm font-bold text-foreground">
            {workload.users.toLocaleString("en-IN")}
          </dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <dt className="text-xs font-medium text-foreground-muted">
            Storage Requirement
          </dt>
          <dd className="mt-1 font-mono text-sm font-bold text-foreground">
            {workload.storageGB} GB
          </dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <dt className="text-xs font-medium text-foreground-muted">
            Monthly Outbound Data Transfer
          </dt>
          <dd className="mt-1 font-mono text-sm font-bold text-foreground">
            {workload.monthlyDataTransferGB} GB/month
          </dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <dt className="text-xs font-medium text-foreground-muted">
            OS-Level Control Needed
          </dt>
          <dd className="mt-1 text-sm font-bold text-foreground">
            {workload.needsOSControl ? "Yes" : "No"}
          </dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface-muted/50 p-4">
          <dt className="text-xs font-medium text-foreground-muted">
            Must Stay on College Campus
          </dt>
          <dd className="mt-1 text-sm font-bold text-foreground">
            {workload.mustStayOnCampus ? "Yes" : "No"}
          </dd>
        </div>
      </dl>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">
            Submitted 24-Hour Traffic Profile (RPS)
          </h3>
          <p className="font-mono text-xs text-foreground-muted">
            Min: {minRps} · Mean: {meanRps.toFixed(2)} · Peak: {peakRps} RPS
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {workload.hourlyTraffic.map((rps, hour) => (
            <div
              key={hour}
              className="rounded-lg border border-border-subtle bg-surface-muted/40 px-2.5 py-2 text-center"
            >
              <p className="font-mono text-[11px] text-foreground-muted">
                {formatHourLabel(hour)}
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                {rps}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
