import type { Metadata } from "next";
import { WorkloadForm } from "@/components/advisor/WorkloadForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Cost Advisor — ${PROJECT_INFO.name}`,
  description:
    "Enter your workload specification to compare 720-hour costs across On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise, and get transparent recommendations.",
};

export default function AdvisorPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="Cost Advisor"
        title="Workload specification & cost advisor"
        description="Configure your user base, 24-hour RPS profile, storage, outbound transfer, and governance constraints to compare all five models over 720 hours."
      />

      <WorkloadForm />
    </div>
  );
}
