import type {
  AlternativeRejection,
  CostEstimationResult,
  ModelCostBreakdown,
  RecommendationResult,
  RecommendedDeploymentModel,
  RecommendedServiceModel,
} from "../../types/estimate";
import type { WorkloadInput } from "../../types/workload";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function getModel(
  costEstimate: CostEstimationResult,
  id: ModelCostBreakdown["modelId"]
): ModelCostBreakdown {
  const found = costEstimate.models.find((m) => m.modelId === id);
  if (!found) {
    throw new Error(`Missing cost breakdown for model ${id}`);
  }
  return found;
}

/**
 * Deterministic, rule-based cloud advisor recommendation engine.
 * Every rule is transparent and directly derived from workload constraints
 * and the official 720-hour cost comparison.
 */
export function recommendCloudModels(
  workload: WorkloadInput,
  costEstimate: CostEstimationResult
): RecommendationResult {
  const onDemand = getModel(costEstimate, "iaas-ondemand");
  const reserved = getModel(costEstimate, "iaas-reserved");
  const paas = getModel(costEstimate, "paas");
  const saas = getModel(costEstimate, "saas");
  const onPrem = getModel(costEstimate, "on-premise");

  const peakRps = Math.max(...workload.hourlyTraffic);
  const meanRps =
    workload.hourlyTraffic.reduce((sum, v) => sum + v, 0) /
    workload.hourlyTraffic.length;
  const burstRatio = meanRps > 0 ? peakRps / meanRps : 1;

  const rulesTriggered: string[] = [];
  const alternativesRejected: AlternativeRejection[] = [];

  // Rule 1: Campus Data Residency constraint overrides public multi-tenant options
  if (workload.mustStayOnCampus) {
    const recommendedServiceModel: RecommendedServiceModel =
      "Private IaaS / On-Premise";
    const recommendedDeploymentModel: RecommendedDeploymentModel =
      "Private Cloud";

    rulesTriggered.push(
      "Rule 1 (Campus Residency): Data must remain on the college campus, so multi-tenant public cloud services are disallowed."
    );
    if (workload.needsOSControl) {
      rulesTriggered.push(
        "Rule 2 (OS-Level Control): Full operating-system control is needed, reinforcing dedicated Private IaaS / On-premise servers."
      );
    }
    rulesTriggered.push(
      `Rule 3 (Campus Hardware Cost): Amortized On-premise cost is ${formatInr(onPrem.totalMonthlyInr)}/month (${onPrem.selectedTierLabel}).`
    );

    alternativesRejected.push(
      {
        model: "Public Cloud (On-demand / Reserved IaaS)",
        reason:
          "Unsuitable because workloads hosted on third-party public cloud regions violate the campus data residency requirement.",
      },
      {
        model: "PaaS",
        reason:
          "Managed public PaaS stores application data outside campus-controlled hardware and restricts OS-level access.",
      },
      {
        model: "SaaS",
        reason:
          `Vendor-hosted outside the campus network and costs ${formatInr(saas.totalMonthlyInr)}/month for ${workload.users.toLocaleString("en-IN")} users.`,
      },
      {
        model: "Hybrid / Community Cloud",
        reason:
          "Hybrid adds external burst complexity when strict campus residency applies; Community Cloud requires multi-institution governance.",
      }
    );

    return {
      recommendedServiceModel,
      recommendedDeploymentModel,
      estimatedMonthlyTotalInr: onPrem.totalMonthlyInr,
      headlineReason:
        "Private Cloud (On-premise / Private IaaS) is required because campus data residency mandates keeping all workload data inside college-controlled infrastructure.",
      rulesTriggered,
      alternativesRejected,
    };
  }

  // Rule 2: Public Cloud deployment applies when campus residency is not required
  const recommendedDeploymentModel: RecommendedDeploymentModel = "Public Cloud";
  rulesTriggered.push(
    "Rule 1 (Deployment Scope): Campus data residency is not required, so Public Cloud avoids ₹2,40,000 upfront hardware CapEx."
  );

  // Rule 3: OS-level control required -> IaaS (On-Demand vs Reserved)
  if (workload.needsOSControl) {
    rulesTriggered.push(
      "Rule 2 (OS Control): Operating-system-level control is required, eliminating PaaS and SaaS."
    );

    const chooseReserved = reserved.totalMonthlyInr <= onDemand.totalMonthlyInr;
    const chosen = chooseReserved ? reserved : onDemand;
    const recommendedServiceModel: RecommendedServiceModel = chooseReserved
      ? "IaaS (Reserved)"
      : "IaaS (On-Demand)";

    rulesTriggered.push(
      chooseReserved
        ? `Rule 3 (IaaS Pricing): Steady traffic (peak-to-mean ${burstRatio.toFixed(2)}×) makes Reserved IaaS (${formatInr(reserved.totalMonthlyInr)}/mo) cheaper than On-demand IaaS (${formatInr(onDemand.totalMonthlyInr)}/mo).`
        : `Rule 3 (IaaS Pricing): Variable traffic (peak-to-mean ${burstRatio.toFixed(2)}×) makes On-demand IaaS (${formatInr(onDemand.totalMonthlyInr)}/mo) cheaper than Reserved IaaS (${formatInr(reserved.totalMonthlyInr)}/mo).`
    );

    alternativesRejected.push(
      {
        model: chooseReserved ? "On-demand IaaS" : "Reserved IaaS",
        reason: chooseReserved
          ? `Costs ${formatInr(onDemand.totalMonthlyInr)}/month — more expensive than Reserved IaaS with 40% discount.`
          : `Charging ${reserved.peakInstances} peak instances across all 720 hours costs ${formatInr(reserved.totalMonthlyInr)}/month due to off-peak idle hours.`,
      },
      {
        model: "PaaS",
        reason:
          "Unsuitable because PaaS abstracts away the underlying OS and does not provide root/OS-level control.",
      },
      {
        model: "SaaS",
        reason: `No OS or infrastructure control, and per-user pricing totals ${formatInr(saas.totalMonthlyInr)}/month.`,
      },
      {
        model: "On-premise / Private Cloud",
        reason: `Requires ₹2,40,000 upfront hardware CapEx per server (${formatInr(onPrem.totalMonthlyInr)}/month amortized) without a campus residency requirement.`,
      }
    );

    return {
      recommendedServiceModel,
      recommendedDeploymentModel,
      estimatedMonthlyTotalInr: chosen.totalMonthlyInr,
      headlineReason: `${recommendedServiceModel} on Public Cloud is recommended because you require OS-level control and this pricing model yields the lowest 720-hour monthly cost (${formatInr(chosen.totalMonthlyInr)}/mo).`,
      rulesTriggered,
      alternativesRejected,
    };
  }

  // Rule 4: No campus lock and no OS control -> evaluate PaaS, IaaS, and SaaS by cost & ops simplicity
  rulesTriggered.push(
    "Rule 2 (Managed Stack Eligible): OS-level control is not required, so PaaS, IaaS, and SaaS are all eligible."
  );

  const cloudCandidates: Array<{
    serviceModel: RecommendedServiceModel;
    breakdown: ModelCostBreakdown;
  }> = [
    { serviceModel: "PaaS", breakdown: paas },
    { serviceModel: "IaaS (On-Demand)", breakdown: onDemand },
    { serviceModel: "IaaS (Reserved)", breakdown: reserved },
    { serviceModel: "SaaS", breakdown: saas },
  ];

  // Prefer lowest total monthly cost; break exact/near ties (<= 5% over PaaS) in favor of PaaS for lower ops overhead
  const sorted = [...cloudCandidates].sort(
    (a, b) => a.breakdown.totalMonthlyInr - b.breakdown.totalMonthlyInr
  );
  let winner = sorted[0];

  if (
    winner.serviceModel !== "PaaS" &&
    paas.totalMonthlyInr <= winner.breakdown.totalMonthlyInr * 1.05
  ) {
    winner = { serviceModel: "PaaS", breakdown: paas };
    rulesTriggered.push(
      `Rule 3 (Cost + Ops Balance): PaaS (${formatInr(paas.totalMonthlyInr)}/mo) is within 5% of ${sorted[0].breakdown.modelName} (${formatInr(sorted[0].breakdown.totalMonthlyInr)}/mo) while removing OS patching overhead.`
    );
  } else {
    rulesTriggered.push(
      `Rule 3 (Lowest Monthly Total): ${winner.breakdown.modelName} achieves the lowest Public Cloud monthly total at ${formatInr(winner.breakdown.totalMonthlyInr)}/month.`
    );
  }

  for (const candidate of cloudCandidates) {
    if (candidate.serviceModel === winner.serviceModel) continue;
    let reason = `Higher monthly cost (${formatInr(candidate.breakdown.totalMonthlyInr)}/month vs ${formatInr(winner.breakdown.totalMonthlyInr)}/month).`;
    if (candidate.serviceModel === "IaaS (On-Demand)" || candidate.serviceModel === "IaaS (Reserved)") {
      reason =
        candidate.breakdown.totalMonthlyInr >= winner.breakdown.totalMonthlyInr
          ? `Costs ${formatInr(candidate.breakdown.totalMonthlyInr)}/month and requires managing OS patches/security unnecessarily when OS control is not needed.`
          : `Slightly cheaper on compute (${formatInr(candidate.breakdown.totalMonthlyInr)}/month), but requires self-managing the OS when PaaS handles runtime operations.`;
    } else if (candidate.serviceModel === "SaaS") {
      reason =
        saas.totalMonthlyInr >= winner.breakdown.totalMonthlyInr
          ? `Per-user licensing (${formatInr(saas.totalMonthlyInr)}/month for ${workload.users.toLocaleString("en-IN")} users) is costlier than elastic compute for this user count and limits custom code.`
          : `Costs ${formatInr(saas.totalMonthlyInr)}/month — within 5% of ${winner.serviceModel} (${formatInr(winner.breakdown.totalMonthlyInr)}/month), while PaaS avoids per-user seat licensing caps and preserves custom application flexibility.`;
    } else if (candidate.serviceModel === "PaaS") {
      reason = `Costs ${formatInr(paas.totalMonthlyInr)}/month compared to ${formatInr(winner.breakdown.totalMonthlyInr)}/month for ${winner.serviceModel}.`;
    }
    alternativesRejected.push({
      model: candidate.breakdown.modelName,
      reason,
    });
  }

  alternativesRejected.push({
    model: "On-premise / Private Cloud",
    reason: `Not justified without campus residency: ${formatInr(onPrem.totalMonthlyInr)}/month amortized with ₹2,40,000 upfront hardware CapEx and no instant elasticity.`,
  });

  return {
    recommendedServiceModel: winner.serviceModel,
    recommendedDeploymentModel,
    estimatedMonthlyTotalInr: winner.breakdown.totalMonthlyInr,
    headlineReason: `${winner.serviceModel} on Public Cloud is recommended: campus residency and OS-level control are not needed, and it delivers the best monthly value at ${formatInr(winner.breakdown.totalMonthlyInr)}/month.`,
    rulesTriggered,
    alternativesRejected,
  };
}
