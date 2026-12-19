import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateHourlyInstanceSeries,
  calculateRequiredInstances,
  estimateWorkloadCosts,
} from "./cost";
import type { WorkloadInput } from "../../types/workload";

function makeWorkload(
  overrides: Partial<WorkloadInput> = {}
): WorkloadInput {
  return {
    workloadName: "Test Workload",
    users: 100,
    hourlyTraffic: Array.from({ length: 24 }, () => 0),
    storageGB: 0,
    monthlyDataTransferGB: 0,
    needsOSControl: false,
    mustStayOnCampus: false,
    ...overrides,
  };
}

test("Each VM capacity & 70% utilisation threshold calculates exact instances", () => {
  // IaaS Small: 100 * 0.70 = 70 RPS
  assert.equal(calculateRequiredInstances(70, 100), 1);
  assert.equal(calculateRequiredInstances(70.01, 100), 2);
  // IaaS Medium: 200 * 0.70 = 140 RPS
  assert.equal(calculateRequiredInstances(140, 200), 1);
  assert.equal(calculateRequiredInstances(141, 200), 2);
  // IaaS Large: 400 * 0.70 = 280 RPS
  assert.equal(calculateRequiredInstances(280, 400), 1);
  assert.equal(calculateRequiredInstances(281, 400), 2);
  // PaaS: 150 * 0.70 = 105 RPS
  assert.equal(calculateRequiredInstances(105, 150), 1);
  assert.equal(calculateRequiredInstances(106, 150), 2);
});

test("Minimum 1 instance enforced at zero traffic across all models", () => {
  const workload = makeWorkload({
    users: 50,
    hourlyTraffic: Array.from({ length: 24 }, () => 0),
    storageGB: 10,
    monthlyDataTransferGB: 5,
  });
  const result = estimateWorkloadCosts(workload);

  const onDemand = result.models.find((m) => m.modelId === "iaas-ondemand")!;
  const reserved = result.models.find((m) => m.modelId === "iaas-reserved")!;
  const paas = result.models.find((m) => m.modelId === "paas")!;
  const onPrem = result.models.find((m) => m.modelId === "on-premise")!;

  // Storage = 10 * 2 = 20, Transfer = 5 * 5 = 25 (45 total infra add-on)
  assert.equal(onDemand.peakInstances, 1);
  assert.equal(onDemand.computeMonthlyInr, 1 * 4 * 720); // ₹2,880
  assert.equal(onDemand.totalMonthlyInr, 2925);

  assert.equal(reserved.peakInstances, 1);
  assert.equal(reserved.computeMonthlyInr, 1 * 2.4 * 720); // ₹1,728
  assert.equal(reserved.totalMonthlyInr, 1773);

  assert.equal(paas.peakInstances, 1);
  assert.equal(paas.computeMonthlyInr, 1 * 6 * 720); // ₹4,320
  assert.equal(paas.totalMonthlyInr, 4365);

  assert.equal(onPrem.peakInstances, 1);
  assert.equal(onPrem.computeMonthlyInr, 9666.67);
  assert.equal(onPrem.totalMonthlyInr, 9711.67);
});

test("Peak traffic requiring multiple instances calculates all 3 IaaS tiers and hourly sum", () => {
  // 20 hours at 0 RPS (1 Small, 1 Medium, 1 Large)
  // 4 hours at 280 RPS (4 Small @ ₹4 = ₹16/hr; 2 Medium @ ₹8 = ₹16/hr; 1 Large @ ₹16 = ₹16/hr)
  // Daily Small compute = 20*1*4 + 4*4*4 = 80 + 64 = ₹144/day -> ₹4,320/month
  // Daily Medium compute = 20*1*8 + 4*2*8 = 160 + 64 = ₹224/day -> ₹6,720/month
  // Daily Large compute = 20*1*16 + 4*1*16 = 320 + 64 = ₹384/day -> ₹11,520/month
  const curve = Array.from({ length: 24 }, (_, h) => (h < 4 ? 280 : 0));
  const workload = makeWorkload({ hourlyTraffic: curve });
  const result = estimateWorkloadCosts(workload);

  const [small, medium, large] = result.iaasTierComparison.onDemandTiers;
  assert.equal(small.peakInstances, 4);
  assert.equal(small.monthlyComputeInr, 4320);

  assert.equal(medium.peakInstances, 2);
  assert.equal(medium.monthlyComputeInr, 6720);

  assert.equal(large.peakInstances, 1);
  assert.equal(large.monthlyComputeInr, 11520);

  const onDemand = result.models.find((m) => m.modelId === "iaas-ondemand")!;
  assert.equal(onDemand.selectedTierLabel, "IaaS Small");
  assert.equal(onDemand.computeMonthlyInr, 4320);
});

test("Reserved IaaS charges full 720-hour peak commitment at 40% discount", () => {
  // 1 hour at 280 RPS, 23 hours at 0 RPS:
  // Small peak = 4 -> 4 * 2.40 * 720 = ₹6,912
  // Medium peak = 2 -> 2 * 4.80 * 720 = ₹6,912
  // Large peak = 1 -> 1 * 9.60 * 720 = ₹6,912
  const curve = [280, ...Array.from({ length: 23 }, () => 0)];
  const result = estimateWorkloadCosts(makeWorkload({ hourlyTraffic: curve }));
  const reserved = result.models.find((m) => m.modelId === "iaas-reserved")!;

  assert.equal(reserved.computeMonthlyInr, 6912);
  assert.equal(reserved.totalMonthlyInr, 6912);
});

test("PaaS hourly instance calculation scales 1 instance at a time (150 RPS @ 70% = 105 RPS)", () => {
  // 12 hours at 50 RPS (1 inst) + 12 hours at 210 RPS (2 inst)
  // Daily instance-hours = 12*1 + 12*2 = 36 -> Monthly compute = 36 * 30 * ₹6 = ₹6,480
  const curve = Array.from({ length: 24 }, (_, h) => (h < 12 ? 50 : 210));
  const series = calculateHourlyInstanceSeries(curve, 150);
  assert.equal(series.slice(0, 12).every((v) => v === 1), true);
  assert.equal(series.slice(12).every((v) => v === 2), true);

  const result = estimateWorkloadCosts(makeWorkload({ hourlyTraffic: curve }));
  const paas = result.models.find((m) => m.modelId === "paas")!;
  assert.equal(paas.peakInstances, 2);
  assert.equal(paas.averageInstances, 1.5);
  assert.equal(paas.computeMonthlyInr, 6480);
});

test("SaaS user-based calculation charges ₹150/user/month plus uniform storage and transfer", () => {
  // 40 users * 150 = 6000 compute
  // 500 GB storage * 2 = 1000 storage
  // 300 GB transfer * 5 = 1500 transfer
  // Total = 8500
  const result = estimateWorkloadCosts(
    makeWorkload({
      users: 40,
      storageGB: 500,
      monthlyDataTransferGB: 300,
    })
  );
  const saas = result.models.find((m) => m.modelId === "saas")!;
  assert.equal(saas.computeMonthlyInr, 6000);
  assert.equal(saas.storageMonthlyInr, 1000);
  assert.equal(saas.transferMonthlyInr, 1500);
  assert.equal(saas.totalMonthlyInr, 8500);
});

test("All five models apply identical storage and transfer charges once", () => {
  const result = estimateWorkloadCosts(
    makeWorkload({
      users: 12,
      storageGB: 80,
      monthlyDataTransferGB: 60,
    })
  );
  assert.equal(result.models.length, 5);
  for (const model of result.models) {
    assert.equal(model.storageMonthlyInr, 160);
    assert.equal(model.transferMonthlyInr, 300);
    assert.equal(
      model.totalMonthlyInr,
      Math.round((model.computeMonthlyInr + 160 + 300) * 100) / 100
    );
  }
});

test("On-premise amortization scales by 400 RPS @ 70% (280 RPS) without mixing raw CapEx", () => {
  // Peak 300 RPS -> ceil(300 / 280) = 2 servers
  // Each server = 240,000 / 36 + 3,000 = 9,666.6667 -> 2 servers = ₹19,333.33
  const curve = [300, ...Array.from({ length: 23 }, () => 20)];
  const result = estimateWorkloadCosts(
    makeWorkload({
      hourlyTraffic: curve,
      storageGB: 100,
      monthlyDataTransferGB: 40,
    })
  );
  const onPrem = result.models.find((m) => m.modelId === "on-premise")!;
  assert.equal(onPrem.peakInstances, 2);
  assert.equal(onPrem.computeMonthlyInr, 19333.33);
  assert.equal(onPrem.storageMonthlyInr, 200);
  assert.equal(onPrem.transferMonthlyInr, 200);
  assert.equal(onPrem.totalMonthlyInr, 19733.33);
});

test("Storage (₹2/GB) and Transfer (₹5/GB) calculations and cheapest option detection", () => {
  // Small team of 5 users -> SaaS = 750 + 200 + 500 = ₹1,450/mo vs Reserved IaaS = 1728 + 200 + 500 = ₹2,428/mo
  const result = estimateWorkloadCosts(
    makeWorkload({
      users: 5,
      storageGB: 100,
      monthlyDataTransferGB: 100,
    })
  );
  const onDemand = result.models.find((m) => m.modelId === "iaas-ondemand")!;
  const saas = result.models.find((m) => m.modelId === "saas")!;
  assert.equal(onDemand.storageMonthlyInr, 200);
  assert.equal(onDemand.transferMonthlyInr, 500);
  assert.equal(onDemand.totalMonthlyInr, 2880 + 200 + 500);
  assert.equal(saas.computeMonthlyInr, 750);
  assert.equal(saas.storageMonthlyInr, 200);
  assert.equal(saas.transferMonthlyInr, 500);
  assert.equal(saas.totalMonthlyInr, 1450);
  assert.equal(result.cheapestOverall.modelId, "saas");
  assert.equal(result.cheapestOverall.totalMonthlyInr, 1450);
});

test("Invalid inputs and numerical edge cases throw descriptive RangeErrors", () => {
  assert.throws(() => calculateRequiredInstances(-1, 100), RangeError);
  assert.throws(() => calculateRequiredInstances(Number.NaN, 100), RangeError);
  assert.throws(() => calculateRequiredInstances(50, 0), RangeError);
  assert.throws(() => calculateRequiredInstances(50, -100), RangeError);

  assert.throws(
    () =>
      estimateWorkloadCosts(
        makeWorkload({ hourlyTraffic: [10, 20] }) // fewer than 24 hours
      ),
    RangeError
  );
  assert.throws(
    () => estimateWorkloadCosts(makeWorkload({ storageGB: -5 })),
    RangeError
  );
  assert.throws(
    () => estimateWorkloadCosts(makeWorkload({ monthlyDataTransferGB: Number.POSITIVE_INFINITY })),
    RangeError
  );
  assert.throws(
    () => estimateWorkloadCosts(makeWorkload({ users: 0 })),
    RangeError
  );
});

test("Mixed Reserved + On-Demand plan optimizes burst savings on E-commerce curve", () => {
  const ecomCurve = [
    12, 6.5, 3.5, 2, 2, 3, 6.5, 14, 24, 30, 42, 68, 85, 78, 46, 32, 38, 58, 92,
    118.5, 110, 74, 42, 24,
  ];
  const result = estimateWorkloadCosts(
    makeWorkload({
      users: 12000,
      hourlyTraffic: ecomCurve,
      storageGB: 400,
      monthlyDataTransferGB: 1800,
    })
  );
  assert.equal(result.mixedPlan.reservedBaseInstances, 1);
  assert.equal(result.mixedPlan.tierLabel, "IaaS Small");
  assert.equal(result.mixedPlan.reservedComputeInr, 1728);
  assert.equal(result.mixedPlan.ondemandBurstComputeInr, 720);
  assert.equal(result.mixedPlan.totalMonthlyInr, 12248);
  assert.equal(result.mixedPlan.savingsVsBestSingleIaaSInr, 1008);
});

test("On-premise break-even returns recovery months when cheaper monthly, or null when unrecoverable", () => {
  const ecomCurve = [
    12, 6.5, 3.5, 2, 2, 3, 6.5, 14, 24, 30, 42, 68, 85, 78, 46, 32, 38, 58, 92,
    118.5, 110, 74, 42, 24,
  ];
  const ecom = estimateWorkloadCosts(
    makeWorkload({
      users: 12000,
      hourlyTraffic: ecomCurve,
      storageGB: 400,
      monthlyDataTransferGB: 1800,
    })
  );
  assert.equal(ecom.onPremiseBreakEven.breakEvenMonths, 526.32);

  // When cloud compute <= ₹3,000 maintenance (e.g. Reserved Small = ₹1,728), CapEx never recovers
  const unrecoverable = estimateWorkloadCosts(
    makeWorkload({
      users: 3500,
      storageGB: 250,
      monthlyDataTransferGB: 600,
    })
  );
  assert.equal(unrecoverable.onPremiseBreakEven.breakEvenMonths, null);

  // Exact zero-savings boundary (Reserved Medium = ₹3,456 > 3000? Let's test fractional zero-diff: SaaS 20 users = ₹3,000 == ₹3,000 maintenance with fractional storage 0.1 + 0.2)
  const exactZeroDiff = estimateWorkloadCosts(
    makeWorkload({
      users: 20,
      storageGB: 0.1 + 0.2,
      monthlyDataTransferGB: 0,
    })
  );
  assert.equal(exactZeroDiff.onPremiseBreakEven.breakEvenMonths, null);
});
