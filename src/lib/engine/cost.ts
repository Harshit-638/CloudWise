import {
  CLOUDWISE_CONFIG,
  DAYS_PER_MONTH,
  RATE_CARD,
} from "../../config/cloudwise";
import type {
  CostEstimationResult,
  IaaSTierCostOption,
  MixedPlanOptimization,
  ModelCostBreakdown,
  OnPremiseBreakEven,
} from "../../types/estimate";
import type { WorkloadInput } from "../../types/workload";

export function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Official CloudWise instance sizing formula:
 * max(1, ceil(requests_per_second / (instance_capacity * 0.70)))
 */
export function calculateRequiredInstances(
  requestsPerSecond: number,
  instanceCapacityRps: number
): number {
  if (!Number.isFinite(instanceCapacityRps) || instanceCapacityRps <= 0) {
    throw new RangeError("Instance capacity must be a positive finite number.");
  }
  if (!Number.isFinite(requestsPerSecond) || requestsPerSecond < 0) {
    throw new RangeError(
      "Requests per second must be a non-negative finite number."
    );
  }
  const effectiveCapacity =
    instanceCapacityRps * CLOUDWISE_CONFIG.targetUtilisation;
  const raw = Math.ceil(requestsPerSecond / effectiveCapacity);
  return Math.max(CLOUDWISE_CONFIG.minimumInstances, raw);
}

export function calculateHourlyInstanceSeries(
  hourlyTraffic: number[],
  instanceCapacityRps: number
): number[] {
  if (hourlyTraffic.length !== 24) {
    throw new RangeError(
      `Hourly traffic curve must contain exactly 24 values (received ${hourlyTraffic.length}).`
    );
  }
  return hourlyTraffic.map((rps) =>
    calculateRequiredInstances(rps, instanceCapacityRps)
  );
}

function assertValidWorkloadForCosting(workload: WorkloadInput): void {
  if (!Number.isInteger(workload.users) || workload.users < 1) {
    throw new RangeError("Users must be a positive whole integer.");
  }
  if (!Number.isFinite(workload.storageGB) || workload.storageGB < 0) {
    throw new RangeError("Storage GB must be a non-negative finite number.");
  }
  if (
    !Number.isFinite(workload.monthlyDataTransferGB) ||
    workload.monthlyDataTransferGB < 0
  ) {
    throw new RangeError(
      "Monthly outbound data transfer GB must be a non-negative finite number."
    );
  }
  if (workload.hourlyTraffic.length !== 24) {
    throw new RangeError(
      `Hourly traffic curve must contain exactly 24 values (received ${workload.hourlyTraffic.length}).`
    );
  }
  for (let h = 0; h < workload.hourlyTraffic.length; h++) {
    const rps = workload.hourlyTraffic[h];
    if (!Number.isFinite(rps) || rps < 0) {
      throw new RangeError(
        `Hourly traffic at hour ${h} must be a non-negative finite number.`
      );
    }
  }
}

function calculateOnDemandIaaSOptions(
  hourlyTraffic: number[]
): {
  bestBreakdown: ModelCostBreakdown;
  bestSeries: number[];
  bestTierHourlyRate: number;
  bestTierId: "iaas-small" | "iaas-medium" | "iaas-large";
  tiers: IaaSTierCostOption[];
} {
  const tiers: IaaSTierCostOption[] = [];
  let bestTier: (typeof RATE_CARD.iaasTiers)[number] = RATE_CARD.iaasTiers[0];
  let bestSeries: number[] = [];
  let bestCompute = Number.POSITIVE_INFINITY;

  for (const tier of RATE_CARD.iaasTiers) {
    const series = calculateHourlyInstanceSeries(
      hourlyTraffic,
      tier.capacityRps
    );
    const dailyCompute = series.reduce(
      (sum, count) => sum + count * tier.hourlyPriceInr,
      0
    );
    const monthlyCompute = roundInr(dailyCompute * DAYS_PER_MONTH);
    const peakInstances = Math.max(...series);

    tiers.push({
      tierId: tier.id,
      tierLabel: tier.label,
      hourlyPriceInr: tier.hourlyPriceInr,
      capacityRps: tier.capacityRps,
      peakInstances,
      monthlyComputeInr: monthlyCompute,
    });

    if (monthlyCompute < bestCompute) {
      bestCompute = monthlyCompute;
      bestTier = tier;
      bestSeries = series;
    }
  }

  const peakInstances = Math.max(...bestSeries);
  const avgInstances = roundInr(
    bestSeries.reduce((sum, n) => sum + n, 0) / bestSeries.length
  );

  return {
    bestSeries,
    bestTierHourlyRate: bestTier.hourlyPriceInr,
    bestTierId: bestTier.id,
    tiers,
    bestBreakdown: {
      modelId: "iaas-ondemand",
      modelName: "On-demand IaaS",
      category: "IaaS",
      selectedTierLabel: bestTier.label,
      capacitySummary: `${bestTier.capacityRps} RPS/instance (${Math.round(bestTier.capacityRps * CLOUDWISE_CONFIG.targetUtilisation)} RPS @ 70%)`,
      peakInstances,
      averageInstances: avgInstances,
      computeMonthlyInr: bestCompute,
      storageMonthlyInr: 0,
      transferMonthlyInr: 0,
      totalMonthlyInr: bestCompute,
      assumptionNote: `Auto-selected ${bestTier.label} (₹${bestTier.hourlyPriceInr}/hr) as lowest-cost IaaS tier across ${CLOUDWISE_CONFIG.monthHours} monthly hours.`,
    },
  };
}

function calculateReservedIaaSOptions(hourlyTraffic: number[]): {
  bestBreakdown: ModelCostBreakdown;
  tiers: IaaSTierCostOption[];
} {
  const tiers: IaaSTierCostOption[] = [];
  let bestTier: (typeof RATE_CARD.iaasTiers)[number] = RATE_CARD.iaasTiers[0];
  let bestCompute = Number.POSITIVE_INFINITY;
  let bestPeak = 1;

  for (const tier of RATE_CARD.iaasTiers) {
    const series = calculateHourlyInstanceSeries(
      hourlyTraffic,
      tier.capacityRps
    );
    const peakInstances = Math.max(...series);
    const discountedHourlyRate =
      tier.hourlyPriceInr * (1 - RATE_CARD.reservedIaaSDiscount);
    const monthlyCompute = roundInr(
      peakInstances * discountedHourlyRate * CLOUDWISE_CONFIG.monthHours
    );

    tiers.push({
      tierId: tier.id,
      tierLabel: tier.label,
      hourlyPriceInr: roundInr(discountedHourlyRate),
      capacityRps: tier.capacityRps,
      peakInstances,
      monthlyComputeInr: monthlyCompute,
    });

    if (monthlyCompute < bestCompute) {
      bestCompute = monthlyCompute;
      bestTier = tier;
      bestPeak = peakInstances;
    }
  }

  return {
    tiers,
    bestBreakdown: {
      modelId: "iaas-reserved",
      modelName: "Reserved IaaS",
      category: "IaaS (40% discount)",
      selectedTierLabel: `${bestTier.label} Reserved`,
      capacitySummary: `${bestTier.capacityRps} RPS/instance · ${bestPeak} reserved × ${CLOUDWISE_CONFIG.monthHours}h`,
      peakInstances: bestPeak,
      averageInstances: bestPeak,
      computeMonthlyInr: bestCompute,
      storageMonthlyInr: 0,
      transferMonthlyInr: 0,
      totalMonthlyInr: bestCompute,
      assumptionNote: `40% discount applied to ${bestTier.label} (₹${roundInr(bestTier.hourlyPriceInr * 0.6)}/hr) across all ${CLOUDWISE_CONFIG.monthHours} hours sized for peak demand.`,
    },
  };
}

function calculateMixedIaaSPlan(
  hourlyTraffic: number[],
  bestSingleIaaSComputeInr: number
): MixedPlanOptimization {
  let bestPlan: MixedPlanOptimization | null = null;

  for (const tier of RATE_CARD.iaasTiers) {
    const series = calculateHourlyInstanceSeries(
      hourlyTraffic,
      tier.capacityRps
    );
    const peak = Math.max(...series);
    const discountedRate =
      tier.hourlyPriceInr * (1 - RATE_CARD.reservedIaaSDiscount);

    for (let base = 0; base <= peak; base++) {
      const reservedCompute =
        base * discountedRate * CLOUDWISE_CONFIG.monthHours;
      const dailyBurstCompute = series.reduce(
        (sum, req) => sum + Math.max(0, req - base) * tier.hourlyPriceInr,
        0
      );
      const burstCompute = dailyBurstCompute * DAYS_PER_MONTH;
      const totalCompute = roundInr(reservedCompute + burstCompute);

      if (!bestPlan || totalCompute < bestPlan.totalComputeInr) {
        bestPlan = {
          reservedBaseInstances: base,
          tierLabel: tier.label,
          reservedComputeInr: roundInr(reservedCompute),
          ondemandBurstComputeInr: roundInr(burstCompute),
          totalComputeInr: totalCompute,
          totalMonthlyInr: totalCompute,
          savingsVsBestSingleIaaSInr: roundInr(
            bestSingleIaaSComputeInr - totalCompute
          ),
        };
      }
    }
  }

  return (
    bestPlan ?? {
      reservedBaseInstances: 1,
      tierLabel: "IaaS Small",
      reservedComputeInr: 0,
      ondemandBurstComputeInr: 0,
      totalComputeInr: bestSingleIaaSComputeInr,
      totalMonthlyInr: bestSingleIaaSComputeInr,
      savingsVsBestSingleIaaSInr: 0,
    }
  );
}

export function estimateWorkloadCosts(
  workload: WorkloadInput
): CostEstimationResult {
  assertValidWorkloadForCosting(workload);

  const storageMonthlyInr = roundInr(
    workload.storageGB * RATE_CARD.storagePerGbMonthInr
  );
  const transferMonthlyInr = roundInr(
    workload.monthlyDataTransferGB * RATE_CARD.dataTransferOutPerGbInr
  );

  // 1. On-demand IaaS
  const onDemand = calculateOnDemandIaaSOptions(workload.hourlyTraffic);
  const onDemandModel: ModelCostBreakdown = {
    ...onDemand.bestBreakdown,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: roundInr(
      onDemand.bestBreakdown.computeMonthlyInr +
        storageMonthlyInr +
        transferMonthlyInr
    ),
  };

  // 2. Reserved IaaS
  const reserved = calculateReservedIaaSOptions(workload.hourlyTraffic);
  const reservedModel: ModelCostBreakdown = {
    ...reserved.bestBreakdown,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: roundInr(
      reserved.bestBreakdown.computeMonthlyInr +
        storageMonthlyInr +
        transferMonthlyInr
    ),
  };

  // 3. PaaS
  const paasSeries = calculateHourlyInstanceSeries(
    workload.hourlyTraffic,
    RATE_CARD.paas.capacityRps
  );
  const paasPeak = Math.max(...paasSeries);
  const paasAvg = roundInr(
    paasSeries.reduce((sum, n) => sum + n, 0) / paasSeries.length
  );
  const paasCompute = roundInr(
    paasSeries.reduce(
      (sum, count) => sum + count * RATE_CARD.paas.hourlyPriceInr,
      0
    ) * DAYS_PER_MONTH
  );
  const paasModel: ModelCostBreakdown = {
    modelId: "paas",
    modelName: "PaaS",
    category: "Platform as a Service",
    selectedTierLabel: "Managed App Container",
    capacitySummary: `${RATE_CARD.paas.capacityRps} RPS/instance (${Math.round(RATE_CARD.paas.capacityRps * CLOUDWISE_CONFIG.targetUtilisation)} RPS @ 70%)`,
    peakInstances: paasPeak,
    averageInstances: paasAvg,
    computeMonthlyInr: paasCompute,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: roundInr(
      paasCompute + storageMonthlyInr + transferMonthlyInr
    ),
    assumptionNote: `₹${RATE_CARD.paas.hourlyPriceInr}/hr per managed instance scaled hourly across ${CLOUDWISE_CONFIG.monthHours} hours.`,
  };

  // 4. SaaS
  const saasCompute = roundInr(
    workload.users * RATE_CARD.saas.monthlyPricePerUserInr
  );
  const saasModel: ModelCostBreakdown = {
    modelId: "saas",
    modelName: "SaaS",
    category: "Software as a Service",
    selectedTierLabel: "Per-User Subscription",
    capacitySummary: "Unlimited RPS (vendor-managed)",
    peakInstances: 1,
    averageInstances: 1,
    computeMonthlyInr: saasCompute,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: roundInr(
      saasCompute + storageMonthlyInr + transferMonthlyInr
    ),
    assumptionNote: `Rate-card-based modelling assumption: ₹${RATE_CARD.saas.monthlyPricePerUserInr}/user/month × ${workload.users.toLocaleString("en-IN")} users plus official storage (₹${RATE_CARD.storagePerGbMonthInr}/GB/mo) and outbound transfer (₹${RATE_CARD.dataTransferOutPerGbInr}/GB) applied once.`,
  };

  // 5. On-premise
  const peakRps = Math.max(...workload.hourlyTraffic);
  const onPremServers = calculateRequiredInstances(
    peakRps,
    RATE_CARD.onPremise.capacityRps
  );
  const capexPerMonthPerServer =
    RATE_CARD.onPremise.hardwareCapexInr /
    RATE_CARD.onPremise.amortizationMonths;
  const monthlyPerServer =
    capexPerMonthPerServer + RATE_CARD.onPremise.monthlyMaintenanceInr;
  const onPremCompute = roundInr(onPremServers * monthlyPerServer);
  const onPremModel: ModelCostBreakdown = {
    modelId: "on-premise",
    modelName: "On-premise",
    category: "Private Campus Hardware",
    selectedTierLabel: `${onPremServers} Campus ${onPremServers === 1 ? "Server" : "Servers"}`,
    capacitySummary: `${RATE_CARD.onPremise.capacityRps} RPS/server (${Math.round(RATE_CARD.onPremise.capacityRps * CLOUDWISE_CONFIG.targetUtilisation)} RPS @ 70%)`,
    peakInstances: onPremServers,
    averageInstances: onPremServers,
    computeMonthlyInr: onPremCompute,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: roundInr(
      onPremCompute + storageMonthlyInr + transferMonthlyInr
    ),
    assumptionNote: `₹2,40,000 CapEx amortized over 36 months (₹${roundInr(capexPerMonthPerServer).toLocaleString("en-IN")}/mo) + ₹3,000/mo maintenance per ${RATE_CARD.onPremise.capacityRps} RPS server.`,
  };

  const models = [
    onDemandModel,
    reservedModel,
    paasModel,
    saasModel,
    onPremModel,
  ];

  const cheapestOverall = models.reduce((best, current) =>
    current.totalMonthlyInr < best.totalMonthlyInr ? current : best
  );

  // Mixed Reserved-Base + On-Demand-Peak optimization
  const bestSingleIaaSCompute = Math.min(
    onDemand.bestBreakdown.computeMonthlyInr,
    reserved.bestBreakdown.computeMonthlyInr
  );
  const mixedRaw = calculateMixedIaaSPlan(
    workload.hourlyTraffic,
    bestSingleIaaSCompute
  );
  const mixedPlan: MixedPlanOptimization = {
    ...mixedRaw,
    totalMonthlyInr: roundInr(
      mixedRaw.totalComputeInr + storageMonthlyInr + transferMonthlyInr
    ),
  };

  // On-premise break-even vs cheapest public cloud option
  const publicCloudOptions = [onDemandModel, reservedModel, paasModel, saasModel];
  const cheapestCloud = publicCloudOptions.reduce((best, curr) =>
    curr.totalMonthlyInr < best.totalMonthlyInr ? curr : best
  );
  const totalCapexInr = onPremServers * RATE_CARD.onPremise.hardwareCapexInr;
  const monthlyRecurringOnPremInr = roundInr(
    onPremServers * RATE_CARD.onPremise.monthlyMaintenanceInr +
      storageMonthlyInr +
      transferMonthlyInr
  );
  const monthlyNetOnPremSavings = roundInr(
    cheapestCloud.totalMonthlyInr - monthlyRecurringOnPremInr
  );

  const onPremiseBreakEven: OnPremiseBreakEven =
    monthlyNetOnPremSavings > 0
      ? {
          hardwareCapexPerServerInr: RATE_CARD.onPremise.hardwareCapexInr,
          serversRequired: onPremServers,
          totalCapexInr,
          monthlyRecurringOnPremInr,
          cheapestCloudMonthlyInr: cheapestCloud.totalMonthlyInr,
          cheapestCloudModelName: cheapestCloud.modelName,
          breakEvenMonths: roundInr(totalCapexInr / monthlyNetOnPremSavings),
          summary: `Upfront CapEx of ₹${totalCapexInr.toLocaleString("en-IN")} recovers in ${roundInr(totalCapexInr / monthlyNetOnPremSavings)} months against ${cheapestCloud.modelName} (₹${cheapestCloud.totalMonthlyInr.toLocaleString("en-IN")}/mo).`,
        }
      : {
          hardwareCapexPerServerInr: RATE_CARD.onPremise.hardwareCapexInr,
          serversRequired: onPremServers,
          totalCapexInr,
          monthlyRecurringOnPremInr,
          cheapestCloudMonthlyInr: cheapestCloud.totalMonthlyInr,
          cheapestCloudModelName: cheapestCloud.modelName,
          breakEvenMonths: null,
          summary: `On-premise does not break even against ${cheapestCloud.modelName} because recurring maintenance + storage/egress (₹${monthlyRecurringOnPremInr.toLocaleString("en-IN")}/mo) already equals or exceeds ${cheapestCloud.modelName} (₹${cheapestCloud.totalMonthlyInr.toLocaleString("en-IN")}/mo).`,
        };

  return {
    models,
    cheapestOverall,
    iaasTierComparison: {
      onDemandTiers: onDemand.tiers,
      reservedTiers: reserved.tiers,
    },
    mixedPlan,
    onPremiseBreakEven,
    assumptions: [
      `Standard billing horizon is ${CLOUDWISE_CONFIG.monthHours} hours/month (30 days × 24 hours).`,
      `Required instances per hour follow max(1, ceil(RPS / (capacity × ${CLOUDWISE_CONFIG.targetUtilisation.toFixed(2)}))).`,
      `Rate-card-based modelling assumption: storage (₹${RATE_CARD.storagePerGbMonthInr}/GB/mo) and outbound data transfer (₹${RATE_CARD.dataTransferOutPerGbInr}/GB) are added separately once to all five comparable options (On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise).`,
      `SaaS compute equals users × ₹${RATE_CARD.saas.monthlyPricePerUserInr}/month; since the official rate card does not specify free storage or bandwidth for SaaS, storage and transfer charges are added uniformly rather than assumed bundled.`,
      `On-demand IaaS and Reserved IaaS automatically select the lowest-cost tier among Small (100 RPS), Medium (200 RPS), and Large (400 RPS).`,
    ],
  };
}
