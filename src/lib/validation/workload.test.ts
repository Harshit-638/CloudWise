import assert from "node:assert/strict";
import test from "node:test";
import { cloneTemplateDraft } from "../workload-templates";
import {
  createEmptyWorkloadDraft,
  validateWorkloadDraft,
} from "./workload";
import type { WorkloadDraft } from "../../types/workload";

function makeValidCustomDraft(): WorkloadDraft {
  return {
    workloadName: "Research Compute Portal",
    users: "1500",
    hourlyTraffic: Array.from({ length: 24 }, (_, h) =>
      String(Number((2.5 + h * 0.5).toFixed(1)))
    ),
    storageGB: "120",
    monthlyDataTransferGB: "350.5",
    needsOSControl: "yes",
    mustStayOnCampus: "no",
  };
}

test("1. Valid custom workload passes validation", () => {
  const result = validateWorkloadDraft(makeValidCustomDraft());
  assert.equal(result.valid, true);
  assert.equal(result.summary.length, 0);
  assert.ok(result.data);
  assert.equal(result.data.workloadName, "Research Compute Portal");
  assert.equal(result.data.users, 1500);
  assert.equal(result.data.hourlyTraffic.length, 24);
  assert.equal(result.data.storageGB, 120);
  assert.equal(result.data.monthlyDataTransferGB, 350.5);
  assert.equal(result.data.needsOSControl, true);
  assert.equal(result.data.mustStayOnCampus, false);
});

test("2. College ERP template produces valid WorkloadInput", () => {
  const draft = cloneTemplateDraft("college-erp");
  assert.ok(draft);
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, true);
  assert.ok(result.data);
  assert.equal(result.data.hourlyTraffic.length, 24);
  assert.equal(result.data.mustStayOnCampus, true);
});

test("3. Food Delivery template produces valid WorkloadInput", () => {
  const draft = cloneTemplateDraft("food-delivery");
  assert.ok(draft);
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, true);
  assert.ok(result.data);
  assert.equal(result.data.hourlyTraffic.length, 24);
  assert.equal(result.data.mustStayOnCampus, false);
});

test("4. Empty workload name fails validation", () => {
  const draft = { ...makeValidCustomDraft(), workloadName: "   " };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.workloadName);
});

test("5. Zero users fails validation", () => {
  const draft = { ...makeValidCustomDraft(), users: "0" };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.match(result.fieldErrors.users ?? "", /at least 1|cannot be 0/i);
});

test("6. Negative users fails validation", () => {
  const draft = { ...makeValidCustomDraft(), users: "-10" };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.match(result.fieldErrors.users ?? "", /negative|positive/i);
});

test("7. Missing hourly traffic values fail validation without coercing to zero", () => {
  const draft = makeValidCustomDraft();
  draft.hourlyTraffic[5] = "";
  draft.hourlyTraffic[14] = "   ";
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.hourlyTraffic);
  assert.equal(result.hourlyErrors[5], "Required");
  assert.equal(result.hourlyErrors[14], "Required");
  assert.equal(draft.hourlyTraffic[5], "");
  assert.equal(draft.hourlyTraffic[14], "   ");
});

test("8. More or fewer than 24 hourly values fail validation", () => {
  const fewer = makeValidCustomDraft();
  fewer.hourlyTraffic = fewer.hourlyTraffic.slice(0, 23);
  const fewerRes = validateWorkloadDraft(fewer);
  assert.equal(fewerRes.valid, false);
  assert.match(fewerRes.fieldErrors.hourlyTraffic ?? "", /exactly 24/i);

  const more = makeValidCustomDraft();
  more.hourlyTraffic = [...more.hourlyTraffic, "5"];
  const moreRes = validateWorkloadDraft(more);
  assert.equal(moreRes.valid, false);
  assert.match(moreRes.fieldErrors.hourlyTraffic ?? "", /exactly 24/i);
});

test("9. Negative traffic value fails validation", () => {
  const draft = makeValidCustomDraft();
  draft.hourlyTraffic[12] = "-2.5";
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.hourlyTraffic);
  assert.equal(result.hourlyErrors[12], "Cannot be negative");
});

test("10. Negative storage fails validation", () => {
  const draft = { ...makeValidCustomDraft(), storageGB: "-1" };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.match(result.fieldErrors.storageGB ?? "", /negative/i);
});

test("11. Negative data transfer fails validation", () => {
  const draft = { ...makeValidCustomDraft(), monthlyDataTransferGB: "-0.5" };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.match(result.fieldErrors.monthlyDataTransferGB ?? "", /negative/i);
});

test("12. Missing OS-level control selection fails validation", () => {
  const draft = { ...makeValidCustomDraft(), needsOSControl: "" as const };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.needsOSControl);
});

test("13. Missing campus residency selection fails validation", () => {
  const draft = { ...makeValidCustomDraft(), mustStayOnCampus: "" as const };
  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.mustStayOnCampus);
});

test("14. Reset returns empty draft that fails empty submission cleanly", () => {
  const empty = createEmptyWorkloadDraft();
  assert.equal(empty.workloadName, "");
  assert.equal(empty.users, "");
  assert.equal(empty.hourlyTraffic.length, 24);
  assert.ok(empty.hourlyTraffic.every((v) => v === ""));
  assert.equal(empty.needsOSControl, "");
  assert.equal(empty.mustStayOnCampus, "");

  const result = validateWorkloadDraft(empty);
  assert.equal(result.valid, false);
  assert.equal(result.summary.length, 7);
});

test("15. Valid template modified manually stays valid and reflects edits", () => {
  const draft = cloneTemplateDraft("college-erp");
  assert.ok(draft);
  draft.workloadName = "ABES Timetable Portal Custom";
  draft.users = "4200";
  draft.hourlyTraffic[10] = "55.5";
  draft.needsOSControl = "yes";

  const result = validateWorkloadDraft(draft);
  assert.equal(result.valid, true);
  assert.ok(result.data);
  assert.equal(result.data.workloadName, "ABES Timetable Portal Custom");
  assert.equal(result.data.users, 4200);
  assert.equal(result.data.hourlyTraffic[10], 55.5);
  assert.equal(result.data.needsOSControl, true);
});
