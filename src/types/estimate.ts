import type { WorkloadInput } from "./workload";

export type CostModelId =
  | "iaas-ondemand"
  | "iaas-reserved"
  | "paas"
  | "saas"
  | "on-premise";

export type RecommendedServiceModel =
  | "IaaS (On-Demand)"
  | "IaaS (Reserved)"
  | "PaaS"
  | "SaaS"
  | "Private IaaS / On-Premise";

export type RecommendedDeploymentModel =
  | "Public Cloud"
  | "Private Cloud"
  | "Hybrid Cloud"
  | "Community Cloud";

export interface IaaSTierCostOption {
  tierId: "iaas-small" | "iaas-medium" | "iaas-large";
  tierLabel: string;
  hourlyPriceInr: number;
  capacityRps: number;
  peakInstances: number;
  monthlyComputeInr: number;
}

export interface ModelCostBreakdown {
  modelId: CostModelId;
  modelName: string;
  category: string;
  selectedTierLabel: string;
  capacitySummary: string;
  peakInstances: number;
  averageInstances: number;
  computeMonthlyInr: number;
  storageMonthlyInr: number;
  transferMonthlyInr: number;
  totalMonthlyInr: number;
  assumptionNote: string;
}

export interface MixedPlanOptimization {
  reservedBaseInstances: number;
  tierLabel: string;
  reservedComputeInr: number;
  ondemandBurstComputeInr: number;
  totalComputeInr: number;
  totalMonthlyInr: number;
  savingsVsBestSingleIaaSInr: number;
}

export interface OnPremiseBreakEven {
  hardwareCapexPerServerInr: number;
  serversRequired: number;
  totalCapexInr: number;
  monthlyRecurringOnPremInr: number;
  cheapestCloudMonthlyInr: number;
  cheapestCloudModelName: string;
  breakEvenMonths: number | null;
  summary: string;
}

export interface CostEstimationResult {
  models: ModelCostBreakdown[];
  cheapestOverall: ModelCostBreakdown;
  iaasTierComparison: {
    onDemandTiers: IaaSTierCostOption[];
    reservedTiers: IaaSTierCostOption[];
  };
  mixedPlan: MixedPlanOptimization;
  onPremiseBreakEven: OnPremiseBreakEven;
  assumptions: string[];
}

export interface AlternativeRejection {
  model: string;
  reason: string;
}

export interface RecommendationResult {
  recommendedServiceModel: RecommendedServiceModel;
  recommendedDeploymentModel: RecommendedDeploymentModel;
  estimatedMonthlyTotalInr: number;
  headlineReason: string;
  rulesTriggered: string[];
  alternativesRejected: AlternativeRejection[];
}

export type ElasticityModelId =
  | "iaas-small"
  | "iaas-medium"
  | "iaas-large"
  | "paas";

export interface HourlyElasticityPoint {
  hour: number;
  hourLabel: string;
  rps: number;
  requiredInstances: number;
  actualInstances: number;
  fixedPeakInstances: number;
  isUnderProvisioned: boolean;
  shortfallInstances: number;
  requiredCapacityRps: number;
  actualCapacityRps: number;
  hourlyRateInr: number;
  actualHourlyCostInr: number;
  fixedHourlyCostInr: number;
}

export interface ElasticitySimulationResult {
  modelId: ElasticityModelId;
  modelLabel: string;
  instanceCapacityRps: number;
  effectiveCapacityPerInstanceRps: number;
  hourlyPriceInr: number;
  targetUtilisationPercent: number;
  minimumInstances: number;
  scaleUpDelayHours: number;
  fixedPeakInstances: number;
  minRequiredInstances: number;
  maxRequiredInstances: number;
  avgRequiredInstances: number;
  underProvisionedHours: number[];
  underProvisionedHourLabels: string[];
  totalShortfallInstanceHours: number;
  overProvisioningWastePercent: number;
  fixedPeakMonthlyComputeInr: number;
  idealElasticMonthlyComputeInr: number;
  delayedElasticMonthlyComputeInr: number;
  scalingSavingsMonthlyInr: number;
  scalingSavingsPercent: number;
  hourlyTimeline: HourlyElasticityPoint[];
}

export interface FullEstimateResponse {
  workload: WorkloadInput;
  costEstimate: CostEstimationResult;
  recommendation: RecommendationResult;
  elasticity: ElasticitySimulationResult;
  configSnapshot: {
    rollNo: string;
    problem: number;
    targetUtilisation: number;
    minimumInstances: number;
    scaleUpDelayHours: number;
    monthHours: number;
  };
}
