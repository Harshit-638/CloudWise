import {
  CLOUDWISE_CONFIG,
  DAYS_PER_MONTH,
  RATE_CARD,
} from "../../config/cloudwise";
import type {
  ElasticityModelId,
  ElasticitySimulationResult,
  HourlyElasticityPoint,
} from "../../types/estimate";
import { formatHourLabel } from "../validation/workload";
import { calculateRequiredInstances, roundInr } from "./cost";

export interface ElasticityModelSpec {
  id: ElasticityModelId;
  label: string;
  hourlyPriceInr: number;
  capacityRps: number;
}

export const ELASTICITY_MODELS: readonly ElasticityModelSpec[] = [
  ...RATE_CARD.iaasTiers.map((tier) => ({
    id: tier.id as ElasticityModelId,
    label: tier.label,
    hourlyPriceInr: tier.hourlyPriceInr,
    capacityRps: tier.capacityRps,
  })),
  {
    id: "paas",
    label: RATE_CARD.paas.label,
    hourlyPriceInr: RATE_CARD.paas.hourlyPriceInr,
    capacityRps: RATE_CARD.paas.capacityRps,
  },
];

export function getElasticityModelSpec(
  modelId: ElasticityModelId
): ElasticityModelSpec {
  const found = ELASTICITY_MODELS.find((m) => m.id === modelId);
  return found ?? ELASTICITY_MODELS[0];
}

/**
 * Simulates 24-hour autoscaling using official CloudWise parameters:
 * - Target utilisation: 70%
 * - Minimum instances: 1
 * - Scale-up delay: 1 hour
 * - Month horizon: 720 hours (30 days × 24 hours)
 */
export function simulateElasticity(
  hourlyTraffic: number[],
  modelId: ElasticityModelId = "iaas-small"
): ElasticitySimulationResult {
  if (hourlyTraffic.length !== 24) {
    throw new RangeError(
      `Hourly traffic curve must contain exactly 24 values (received ${hourlyTraffic.length}).`
    );
  }
  const spec = getElasticityModelSpec(modelId);
  const effectiveCap = roundInr(
    spec.capacityRps * CLOUDWISE_CONFIG.targetUtilisation
  );

  const requiredSeries = hourlyTraffic.map((rps) =>
    calculateRequiredInstances(rps, spec.capacityRps)
  );
  const fixedPeakInstances = Math.max(...requiredSeries);

  // Account for 1-hour scale-up delay:
  // When required[h] exceeds required[h - 1], the new instances triggered at hour h
  // take 1 hour to spin up, so live instances during hour h equal required[h - 1].
  const actualSeries: number[] = requiredSeries.map((req, hour) => {
    if (hour === 0) return req;
    const previousTarget = requiredSeries[hour - 1];
    return req > previousTarget ? previousTarget : req;
  });

  const underProvisionedHours: number[] = [];
  let totalShortfallInstanceHours = 0;

  const hourlyTimeline: HourlyElasticityPoint[] = hourlyTraffic.map(
    (rps, hour) => {
      const requiredInstances = requiredSeries[hour];
      const actualInstances = actualSeries[hour];
      const shortfallInstances = Math.max(0, requiredInstances - actualInstances);
      const isUnderProvisioned = shortfallInstances > 0;

      if (isUnderProvisioned) {
        underProvisionedHours.push(hour);
        totalShortfallInstanceHours += shortfallInstances;
      }

      return {
        hour,
        hourLabel: formatHourLabel(hour),
        rps,
        requiredInstances,
        actualInstances,
        fixedPeakInstances,
        isUnderProvisioned,
        shortfallInstances,
        requiredCapacityRps: roundInr(requiredInstances * effectiveCap),
        actualCapacityRps: roundInr(actualInstances * effectiveCap),
        hourlyRateInr: spec.hourlyPriceInr,
        actualHourlyCostInr: roundInr(actualInstances * spec.hourlyPriceInr),
        fixedHourlyCostInr: roundInr(fixedPeakInstances * spec.hourlyPriceInr),
      };
    }
  );

  const fixedDailyInstanceHours = fixedPeakInstances * 24;
  const idealDailyInstanceHours = requiredSeries.reduce((s, n) => s + n, 0);
  const actualDailyInstanceHours = actualSeries.reduce((s, n) => s + n, 0);

  const overProvisioningWastePercent =
    fixedDailyInstanceHours > 0
      ? roundInr(
          ((fixedDailyInstanceHours - idealDailyInstanceHours) /
            fixedDailyInstanceHours) *
            100
        )
      : 0;

  const fixedPeakMonthlyComputeInr = roundInr(
    fixedDailyInstanceHours * DAYS_PER_MONTH * spec.hourlyPriceInr
  );
  const idealElasticMonthlyComputeInr = roundInr(
    idealDailyInstanceHours * DAYS_PER_MONTH * spec.hourlyPriceInr
  );
  const delayedElasticMonthlyComputeInr = roundInr(
    actualDailyInstanceHours * DAYS_PER_MONTH * spec.hourlyPriceInr
  );

  const scalingSavingsMonthlyInr = roundInr(
    fixedPeakMonthlyComputeInr - delayedElasticMonthlyComputeInr
  );
  const scalingSavingsPercent =
    fixedPeakMonthlyComputeInr > 0
      ? roundInr(
          (scalingSavingsMonthlyInr / fixedPeakMonthlyComputeInr) * 100
        )
      : 0;

  return {
    modelId: spec.id,
    modelLabel: spec.label,
    instanceCapacityRps: spec.capacityRps,
    effectiveCapacityPerInstanceRps: effectiveCap,
    hourlyPriceInr: spec.hourlyPriceInr,
    targetUtilisationPercent: Math.round(
      CLOUDWISE_CONFIG.targetUtilisation * 100
    ),
    minimumInstances: CLOUDWISE_CONFIG.minimumInstances,
    scaleUpDelayHours: CLOUDWISE_CONFIG.scaleUpDelayHours,
    fixedPeakInstances,
    minRequiredInstances: Math.min(...requiredSeries),
    maxRequiredInstances: fixedPeakInstances,
    avgRequiredInstances: roundInr(idealDailyInstanceHours / 24),
    underProvisionedHours,
    underProvisionedHourLabels: underProvisionedHours.map(formatHourLabel),
    totalShortfallInstanceHours,
    overProvisioningWastePercent,
    fixedPeakMonthlyComputeInr,
    idealElasticMonthlyComputeInr,
    delayedElasticMonthlyComputeInr,
    scalingSavingsMonthlyInr,
    scalingSavingsPercent,
    hourlyTimeline,
  };
}
