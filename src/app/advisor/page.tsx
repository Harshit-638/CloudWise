import type { Metadata } from "next";
import { WorkloadForm } from "@/components/advisor/WorkloadForm";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Cost Advisor — ${PROJECT_INFO.name}`,
  description:
    "Enter and validate your cloud workload specification, 24-hour traffic curve, storage, and residency constraints.",
};

export default function AdvisorPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
            {PROJECT_INFO.problemStatement}
          </span>
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-foreground">
            Step 3 — Workload Input & Validation
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Cost Advisor — Workload Input
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          Specify your application users, 24-hour RPS traffic profile, storage,
          monthly egress, and governance requirements. Cost estimation and
          service recommendations will be added in upcoming steps.
        </p>
      </header>

      <WorkloadForm />
    </div>
  );
}
