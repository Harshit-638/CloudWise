import type { FullEstimateResponse } from "../types/estimate";
import type { WorkloadInput } from "../types/workload";
import { runFullEstimate } from "./engine/estimate";
import { validateWorkloadDraft } from "./validation/workload";
import { WORKLOAD_TEMPLATES } from "./workload-templates";

export interface SampleScenarioRecord {
  id: string;
  workloadName: string;
  subtitle: string;
  users: number;
  recommendedServiceModel: string;
  recommendedDeploymentModel: string;
  estimatedMonthlyTotalInr: number;
  workload: WorkloadInput;
  estimate: FullEstimateResponse;
  isSample: true;
}

function buildSample(
  id: string,
  workloadName: string,
  subtitle: string,
  workload: WorkloadInput
): SampleScenarioRecord {
  const estimate = runFullEstimate(workload);
  return {
    id,
    workloadName,
    subtitle,
    users: workload.users,
    recommendedServiceModel: estimate.recommendation.recommendedServiceModel,
    recommendedDeploymentModel:
      estimate.recommendation.recommendedDeploymentModel,
    estimatedMonthlyTotalInr: estimate.recommendation.estimatedMonthlyTotalInr,
    workload,
    estimate,
    isSample: true,
  };
}

function createSampleScenarios(): readonly SampleScenarioRecord[] {
  const portalDraft = WORKLOAD_TEMPLATES[0].draft;
  const ecommerceDraft = WORKLOAD_TEMPLATES[1].draft;

  const portalRes = validateWorkloadDraft(portalDraft);
  const ecommerceRes = validateWorkloadDraft(ecommerceDraft);

  const samples: SampleScenarioRecord[] = [];

  if (portalRes.valid && portalRes.data) {
    samples.push(
      buildSample(
        "sample-internal-portal",
        "Internal Portal (Sample)",
        "Business-hours operations app with on-premises residency",
        {
          ...portalRes.data,
          workloadName: "Internal Portal (Sample)",
        }
      )
    );
  }

  if (ecommerceRes.valid && ecommerceRes.data) {
    samples.push(
      buildSample(
        "sample-ecommerce-app",
        "E-commerce App (Sample)",
        "Consumer storefront with twin daytime and evening peaks",
        {
          ...ecommerceRes.data,
          workloadName: "E-commerce App (Sample)",
        }
      )
    );
  }

  samples.push(
    buildSample(
      "sample-analytics-api",
      "Partner API Gateway (Sample)",
      "Managed cloud API with sudden burst traffic spikes",
      {
        workloadName: "Partner API Gateway (Sample)",
        users: 800,
        hourlyTraffic: [
          8, 8, 6, 5, 5, 10, 18, 35, 65, 90, 95, 72, 160, 185, 88, 64, 58, 76,
          140, 175, 120, 62, 28, 12,
        ],
        storageGB: 180,
        monthlyDataTransferGB: 950,
        needsOSControl: false,
        mustStayOnCampus: false,
      }
    )
  );

  return samples;
}

export const SAMPLE_SCENARIOS: readonly SampleScenarioRecord[] =
  createSampleScenarios();

export function getSampleScenarioById(
  id: string
): SampleScenarioRecord | undefined {
  return SAMPLE_SCENARIOS.find((sample) => sample.id === id);
}
