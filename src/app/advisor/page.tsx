import type { Metadata } from "next";
import { WorkloadForm } from "@/components/advisor/WorkloadForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Estimate Costs — ${PROJECT_INFO.name}`,
  description:
    "Configure your workload users, traffic shape, storage, transfer, and hosting requirements to estimate 720-hour cloud costs.",
};

export default function AdvisorPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="Cost Advisor"
        title="Estimate your cloud costs"
        description="Configure your user base, traffic pattern, storage, data transfer, and hosting requirements to compare five cloud options over a 720-hour billing month."
      />

      <WorkloadForm />
    </div>
  );
}
