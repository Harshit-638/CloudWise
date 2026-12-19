import type { Metadata } from "next";
import { ElasticitySimulator } from "@/components/simulator/ElasticitySimulator";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Elasticity Simulator — ${PROJECT_INFO.name}`,
  description:
    "See how your infrastructure scales under 70% target utilization and a 1-hour warm-up delay.",
};

export default function SimulatorPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="Elasticity Simulator"
        title="See how your infrastructure scales"
        description="Inspect required instances, 1-hour scale-up delays, SLA breach hours, and scaling savings."
      />

      <ElasticitySimulator />
    </div>
  );
}
