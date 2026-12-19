import type { WorkloadTemplate, WorkloadTemplateId } from "../types/workload";

export const SYNTHETIC_DATA_DISCLAIMER =
  "Sample synthetic traffic profile for cost & elasticity modeling.";

export const WORKLOAD_TEMPLATES: readonly WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "Internal Portal",
    category: "Business Hours · Daytime Peak",
    summary:
      "Internal portal and enterprise operations app with daytime activity and on-premises data residency.",
    disclaimer: SYNTHETIC_DATA_DISCLAIMER,
    draft: {
      workloadName: "Internal Portal",
      users: "3500",
      // 24 illustrative synthetic RPS values (00:00 to 23:00)
      hourlyTraffic: [
        "1.5",
        "1.2",
        "1.0",
        "1.0",
        "1.4",
        "2.5",
        "5.0",
        "12.0",
        "26.5",
        "38.0",
        "42.0",
        "40.5",
        "34.0",
        "36.5",
        "39.0",
        "35.0",
        "28.0",
        "19.5",
        "14.0",
        "10.5",
        "8.0",
        "5.5",
        "3.5",
        "2.0",
      ],
      storageGB: "250",
      monthlyDataTransferGB: "600",
      needsOSControl: "no",
      mustStayOnCampus: "yes",
    },
  },
  {
    id: "food-delivery",
    name: "E-commerce App",
    category: "Consumer Storefront · Midday & Evening Spikes",
    summary:
      "On-demand storefront platform with twin peak bursts during midday and evening traffic.",
    disclaimer: SYNTHETIC_DATA_DISCLAIMER,
    draft: {
      workloadName: "E-commerce App",
      users: "12000",
      // 24 illustrative synthetic RPS values (00:00 to 23:00)
      hourlyTraffic: [
        "12.0",
        "6.5",
        "3.5",
        "2.0",
        "2.0",
        "3.0",
        "6.5",
        "14.0",
        "24.0",
        "30.0",
        "42.0",
        "68.0",
        "85.0",
        "78.0",
        "46.0",
        "32.0",
        "38.0",
        "58.0",
        "92.0",
        "118.5",
        "110.0",
        "74.0",
        "42.0",
        "24.0",
      ],
      storageGB: "400",
      monthlyDataTransferGB: "1800",
      needsOSControl: "no",
      mustStayOnCampus: "no",
    },
  },
];

export function getWorkloadTemplate(
  id: WorkloadTemplateId
): WorkloadTemplate | undefined {
  return WORKLOAD_TEMPLATES.find((template) => template.id === id);
}

export function cloneTemplateDraft(id: WorkloadTemplateId) {
  const template = getWorkloadTemplate(id);
  if (!template) return null;
  return {
    ...template.draft,
    hourlyTraffic: [...template.draft.hourlyTraffic],
  };
}
