import type { Metadata } from "next";
import { ElasticitySimulator } from "@/components/simulator/ElasticitySimulator";
import { PROJECT_INFO } from "@/config/cloudwise";

export const metadata: Metadata = {
  title: `Elasticity Simulator — ${PROJECT_INFO.name}`,
  description:
    "Simulate 24-hour cloud autoscaling with 70% target utilisation, 1 minimum instance, and 1-hour scale-up delay.",
};

export default function SimulatorPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
            {PROJECT_INFO.problemStatement}
          </span>
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-foreground">
            24-Hour Elasticity Simulator
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Elasticity & Scale-Up Delay Simulator
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-foreground-muted sm:text-base">
          Compare fixed peak provisioning against hourly elastic autoscaling
          under the official 70% target utilisation threshold, 1-instance
          minimum floor, and 1-hour provisioning lag.
        </p>
      </header>

      <ElasticitySimulator />
    </div>
  );
}
