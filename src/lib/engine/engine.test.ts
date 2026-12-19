import assert from "node:assert/strict";
import test from "node:test";
import { calculateRequiredInstances, estimateWorkloadCosts } from "./cost";
import { simulateElasticity } from "./elasticity";
import { runFullEstimate } from "./estimate";
import { recommendCloudModels } from "./recommendation";
import type { WorkloadInput } from "../../types/workload";

function makeFlatWorkload(
  rps: number,
  overrides: Partial<WorkloadInput> = {}
): WorkloadInput {
  return {
    workloadName: "Flat Steady Workload",
    users: 500,
    hourlyTraffic: Array.from({ length: 24 }, () => rps),
    storageGB: 100,
    monthlyDataTransferGB: 50,
    needsOSControl: false,
    mustStayOnCampus: false,
    ...overrides,
  };
}

test("Instance sizing uses max(1, ceil(RPS / (capacity * 0.70)))", () => {
  assert.equal(calculateRequiredInstances(0, 100), 1);
  assert.equal(calculateRequiredInstances(70, 100), 1);
  assert.equal(calculateRequiredInstances(70.1, 100), 2);
  assert.equal(calculateRequiredInstances(140, 100), 2);
  assert.equal(calculateRequiredInstances(105, 150), 1);
  assert.equal(calculateRequiredInstances(106, 150), 2);
  assert.equal(calculateRequiredInstances(280, 400), 1);
  assert.equal(calculateRequiredInstances(281, 400), 2);
});

test("720-hour cost calculation matches official rate card exactly on flat 70 RPS", () => {
  const workload = makeFlatWorkload(70, {
    users: 100,
    storageGB: 10,
    monthlyDataTransferGB: 20,
  });
  const result = estimateWorkloadCosts(workload);

  // Storage = 10 * 2 = 20; Transfer = 20 * 5 = 100 (shared infra overhead = 120)
  const onDemand = result.models.find((m) => m.modelId === "iaas-ondemand")!;
  const reserved = result.models.find((m) => m.modelId === "iaas-reserved")!;
  const paas = result.models.find((m) => m.modelId === "paas")!;
  const saas = result.models.find((m) => m.modelId === "saas")!;
  const onPrem = result.models.find((m) => m.modelId === "on-premise")!;

  // Small 100 RPS @ 70% = 70 RPS -> 1 instance * ₹4/hr * 720h = ₹2,880 compute + ₹120 = ₹3,000
  assert.equal(onDemand.computeMonthlyInr, 2880);
  assert.equal(onDemand.storageMonthlyInr, 20);
  assert.equal(onDemand.transferMonthlyInr, 100);
  assert.equal(onDemand.totalMonthlyInr, 3000);

  // Reserved 40% discount -> ₹2.40/hr * 720h = ₹1,728 compute + ₹120 = ₹1,848
  assert.equal(reserved.computeMonthlyInr, 1728);
  assert.equal(reserved.totalMonthlyInr, 1848);

  // PaaS 150 RPS @ 70% = 105 RPS -> 1 instance * ₹6/hr * 720h = ₹4,320 + ₹120 = ₹4,440
  assert.equal(paas.computeMonthlyInr, 4320);
  assert.equal(paas.totalMonthlyInr, 4440);

  // SaaS 100 users * ₹150 = ₹15,000 compute + ₹20 storage + ₹100 transfer = ₹15,120
  assert.equal(saas.computeMonthlyInr, 15000);
  assert.equal(saas.storageMonthlyInr, 20);
  assert.equal(saas.transferMonthlyInr, 100);
  assert.equal(saas.totalMonthlyInr, 15120);

  // On-premise: 1 server (400 RPS @ 70% = 280 RPS) = 240000/36 + 3000 = 9666.67 + 120 = 9786.67
  assert.equal(onPrem.computeMonthlyInr, 9666.67);
  assert.equal(onPrem.totalMonthlyInr, 9786.67);
});

test("Campus residency forces Private Cloud / On-premise recommendation", () => {
  const workload = makeFlatWorkload(40, {
    workloadName: "Campus ERP",
    mustStayOnCampus: true,
    needsOSControl: false,
  });
  const cost = estimateWorkloadCosts(workload);
  const rec = recommendCloudModels(workload, cost);

  assert.equal(rec.recommendedDeploymentModel, "Private Cloud");
  assert.equal(rec.recommendedServiceModel, "Private IaaS / On-Premise");
  assert.ok(rec.rulesTriggered.some((r) => /campus/i.test(r)));
  assert.ok(rec.alternativesRejected.length >= 3);
});

test("OS-level control without campus residency picks IaaS and rejects PaaS/SaaS", () => {
  const workload = makeFlatWorkload(60, {
    needsOSControl: true,
    mustStayOnCampus: false,
  });
  const cost = estimateWorkloadCosts(workload);
  const rec = recommendCloudModels(workload, cost);

  assert.equal(rec.recommendedDeploymentModel, "Public Cloud");
  assert.equal(rec.recommendedServiceModel, "IaaS (Reserved)");
  assert.ok(
    rec.alternativesRejected.some(
      (a) => a.model === "PaaS" && /OS-level control/i.test(a.reason)
    )
  );
});

test("Small team workload recommends SaaS when SaaS is cheapest", () => {
  const workload = makeFlatWorkload(5, {
    users: 8,
    storageGB: 50,
    monthlyDataTransferGB: 50,
    needsOSControl: false,
    mustStayOnCampus: false,
  });
  // SaaS = 8 * 150 + 100 + 250 = ₹1,550 vs Reserved IaaS = 1728 + 100 + 250 = ₹2,078
  const cost = estimateWorkloadCosts(workload);
  const rec = recommendCloudModels(workload, cost);

  assert.equal(rec.recommendedServiceModel, "SaaS");
  assert.equal(rec.estimatedMonthlyTotalInr, 1550);
});

test("Elasticity simulator detects 1-hour scale-up delay shortfall hours and savings", () => {
  // Hours 0-7: 30 RPS (1 inst)
  // Hours 8-11: 120 RPS (2 inst on 100 RPS Small -> hour 8 lags at 1 inst!)
  // Hours 12-13: 250 RPS (4 inst -> hour 12 lags at 2 inst!)
  // Hours 14-23: 30 RPS (1 inst)
  const curve = Array.from({ length: 24 }, (_, h) => {
    if (h >= 8 && h <= 11) return 120;
    if (h >= 12 && h <= 13) return 250;
    return 30;
  });

  const sim = simulateElasticity(curve, "iaas-small");
  assert.equal(sim.fixedPeakInstances, 4);
  assert.deepEqual(sim.underProvisionedHours, [8, 12]);
  assert.deepEqual(sim.underProvisionedHourLabels, ["08:00", "12:00"]);
  assert.equal(sim.hourlyTimeline[8].requiredInstances, 2);
  assert.equal(sim.hourlyTimeline[8].actualInstances, 1);
  assert.equal(sim.hourlyTimeline[8].shortfallInstances, 1);
  assert.equal(sim.hourlyTimeline[12].requiredInstances, 4);
  assert.equal(sim.hourlyTimeline[12].actualInstances, 2);
  assert.equal(sim.hourlyTimeline[12].shortfallInstances, 2);
  assert.equal(sim.totalShortfallInstanceHours, 3);
  assert.ok(sim.overProvisioningWastePercent > 50);
  assert.ok(sim.scalingSavingsMonthlyInr > 0);
});

test("runFullEstimate ties workload, cost, recommendation, and elasticity together", () => {
  const workload = makeFlatWorkload(80, {
    users: 3500,
    hourlyTraffic: [
      5, 5, 5, 5, 5, 10, 20, 40, 80, 120, 150, 140, 110, 100, 90, 80, 60, 40,
      30, 20, 15, 10, 5, 5,
    ],
  });
  const estimate = runFullEstimate(workload);
  assert.equal(estimate.costEstimate.models.length, 5);
  assert.equal(estimate.elasticity.hourlyTimeline.length, 24);
  assert.equal(estimate.configSnapshot.monthHours, 720);
  assert.equal(estimate.configSnapshot.targetUtilisation, 0.7);
});

test("5% PaaS tie-breaker overrides slightly cheaper Public Cloud and explains SaaS accurately", () => {
  // 22 users + 5000 GB storage (₹10,000) + 2000 GB egress (₹10,000) = ₹20,000 shared overhead
  // SaaS = ₹3,300 + ₹20,000 = ₹23,300 (strictly cheapest)
  // Reserved IaaS = ₹3,456 + ₹20,000 = ₹23,456
  // PaaS = ₹4,320 + ₹20,000 = ₹24,320 (+4.38% <= 5% -> PaaS wins via Rule 3 tie-breaker)
  const workload = makeFlatWorkload(80, {
    users: 22,
    storageGB: 5000,
    monthlyDataTransferGB: 2000,
    needsOSControl: false,
    mustStayOnCampus: false,
  });
  const estimate = runFullEstimate(workload);
  assert.equal(estimate.recommendation.recommendedServiceModel, "PaaS");
  const saasRejection = estimate.recommendation.alternativesRejected.find(
    (a) => a.model === "SaaS"
  )!;
  assert.equal(saasRejection.reason.includes("within 5%"), true);
  assert.equal(saasRejection.reason.includes("costlier"), false);
});

test("Elasticity simulator enforces 24-hour curve length and calculates E-commerce lag accurately", () => {
  assert.throws(() => simulateElasticity([10, 20], "iaas-small"), RangeError);
  const ecomCurve = [
    12, 6.5, 3.5, 2, 2, 3, 6.5, 14, 24, 30, 42, 68, 85, 78, 46, 32, 38, 58, 92,
    118.5, 110, 74, 42, 24,
  ];
  const sim = simulateElasticity(ecomCurve, "iaas-small");
  assert.deepEqual(sim.underProvisionedHours, [12, 18]);
  assert.equal(sim.overProvisioningWastePercent, 37.5);
  assert.equal(sim.scalingSavingsMonthlyInr, 2400);
  assert.equal(sim.scalingSavingsPercent, 41.67);
});
