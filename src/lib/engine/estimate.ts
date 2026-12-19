import { CLOUDWISE_CONFIG } from "../../config/cloudwise";
import type {
  ElasticityModelId,
  FullEstimateResponse,
} from "../../types/estimate";
import type { WorkloadInput } from "../../types/workload";
import { estimateWorkloadCosts } from "./cost";
import { simulateElasticity } from "./elasticity";
import { recommendCloudModels } from "./recommendation";

export function pickDefaultElasticityModel(
  recommendationServiceModel: string,
  costEstimate: ReturnType<typeof estimateWorkloadCosts>
): ElasticityModelId {
  if (recommendationServiceModel === "PaaS") {
    return "paas";
  }
  const onDemand = costEstimate.models.find(
    (m) => m.modelId === "iaas-ondemand"
  );
  if (onDemand?.selectedTierLabel.includes("Large")) return "iaas-large";
  if (onDemand?.selectedTierLabel.includes("Medium")) return "iaas-medium";
  return "iaas-small";
}

export function runFullEstimate(
  workload: WorkloadInput,
  elasticityModelId?: ElasticityModelId
): FullEstimateResponse {
  const costEstimate = estimateWorkloadCosts(workload);
  const recommendation = recommendCloudModels(workload, costEstimate);
  const chosenElasticityModel =
    elasticityModelId ??
    pickDefaultElasticityModel(
      recommendation.recommendedServiceModel,
      costEstimate
    );
  const elasticity = simulateElasticity(
    workload.hourlyTraffic,
    chosenElasticityModel
  );

  return {
    workload,
    costEstimate,
    recommendation,
    elasticity,
    configSnapshot: {
      rollNo: CLOUDWISE_CONFIG.rollNo,
      problem: CLOUDWISE_CONFIG.problem,
      targetUtilisation: CLOUDWISE_CONFIG.targetUtilisation,
      minimumInstances: CLOUDWISE_CONFIG.minimumInstances,
      scaleUpDelayHours: CLOUDWISE_CONFIG.scaleUpDelayHours,
      monthHours: CLOUDWISE_CONFIG.monthHours,
    },
  };
}
