import type { Metadata } from "next";
import { WorkloadForm } from "@/components/advisor/WorkloadForm";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Cost Advisor — ${PROJECT_INFO.name}`,
  description:
    "Enter your workload specification to compare 720-hour costs across On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise, and get transparent recommendations.",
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
            Cost Advisor & Recommendations
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Cloud Cost Advisor & Model Recommendation
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          Specify your application users, 24-hour RPS traffic curve, storage,
          monthly egress, and campus/OS constraints to compare all five models
          over a 720-hour month and save shareable scenarios.
        </p>
      </header>

      <WorkloadForm />
    </div>
  );
}
