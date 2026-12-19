import type { WorkloadTemplate, WorkloadTemplateId } from "../types/workload";

export const SYNTHETIC_DATA_DISCLAIMER =
  "Illustrative synthetic sample data only — traffic curves are classroom examples and do not represent real ABES or institutional production telemetry.";

export const WORKLOAD_TEMPLATES: readonly WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    category: "Academic Portal · Daytime Peak",
    summary:
      "Campus attendance, timetable, and exam portal with peak daytime activity and on-campus residency requirement.",
    disclaimer: SYNTHETIC_DATA_DISCLAIMER,
    draft: {
      workloadName: "College ERP Portal (Sample)",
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
    name: "Food Delivery",
    category: "Consumer App · Lunch & Dinner Spikes",
    summary:
      "On-demand ordering platform with twin meal-time bursts during lunch (12:00–14:00) and dinner (19:00–21:00).",
    disclaimer: SYNTHETIC_DATA_DISCLAIMER,
    draft: {
      workloadName: "Food Delivery Platform (Sample)",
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
