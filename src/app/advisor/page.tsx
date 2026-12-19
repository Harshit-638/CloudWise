import type { Metadata } from "next";
import { WorkloadForm } from "@/components/advisor/WorkloadForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Cost Advisor — ${PROJECT_INFO.name}`,
  description:
    "Tell us about your workload to compare cloud costs across five hosting models.",
};

export default function AdvisorPage() {
  return (
    <div className="space-y-6 print-compact-gap">
      <PageHeader
        section="Cost Advisor"
        title="Create a cost estimate"
        description="Tell us about your workload to compare cloud costs."
        hideOnPrint
      />

      <WorkloadForm />
    </div>
  );
}
