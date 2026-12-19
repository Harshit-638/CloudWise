export type YesNoChoice = "yes" | "no" | "";

export type WorkloadTemplateId = "college-erp" | "food-delivery";

export type WorkloadFieldKey =
  | "workloadName"
  | "users"
  | "hourlyTraffic"
  | "storageGB"
  | "monthlyDataTransferGB"
  | "needsOSControl"
  | "mustStayOnCampus";

/**
 * Validated workload input ready for downstream estimation and simulation stages.
 */
export interface WorkloadInput {
  workloadName: string;
  users: number;
  hourlyTraffic: number[];
  storageGB: number;
  monthlyDataTransferGB: number;
  needsOSControl: boolean;
  mustStayOnCampus: boolean;
}

/**
 * Controlled form draft preserving raw user text so invalid entries
 * are never silently coerced or overwritten.
 */
export interface WorkloadDraft {
  workloadName: string;
  users: string;
  hourlyTraffic: string[];
  storageGB: string;
  monthlyDataTransferGB: string;
  needsOSControl: YesNoChoice;
  mustStayOnCampus: YesNoChoice;
}

export interface WorkloadTemplate {
  id: WorkloadTemplateId;
  name: string;
  category: string;
  summary: string;
  disclaimer: string;
  draft: WorkloadDraft;
}

export interface ValidationSummaryItem {
  field: WorkloadFieldKey;
  targetId: string;
  label: string;
  message: string;
}

export interface WorkloadValidationResult {
  valid: boolean;
  data?: WorkloadInput;
  fieldErrors: Partial<Record<WorkloadFieldKey, string>>;
  hourlyErrors: Record<number, string>;
  summary: ValidationSummaryItem[];
}
