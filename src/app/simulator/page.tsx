import type { Metadata } from "next";
import { ElasticitySimulator } from "@/components/simulator/ElasticitySimulator";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Elasticity Simulator — ${PROJECT_INFO.name}`,
  description:
    "Simulate 24-hour cloud autoscaling with 70% target utilisation, 1 minimum instance, and 1-hour scale-up delay.",
};

export default function SimulatorPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="Elasticity Simulator"
        title="24-hour elasticity & scale-up delay simulator"
        description="Compare fixed peak provisioning against hourly elastic scaling under 70% target utilisation, 1 minimum instance, and a 1-hour scale-up delay."
      />

      <ElasticitySimulator />
    </div>
  );
}
