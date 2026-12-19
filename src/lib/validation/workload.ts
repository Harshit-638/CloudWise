import type {
  ValidationSummaryItem,
  WorkloadDraft,
  WorkloadFieldKey,
  WorkloadInput,
  WorkloadValidationResult,
  YesNoChoice,
} from "../../types/workload";

export const WORKLOAD_LIMITS = {
  nameMinLength: 3,
  nameMaxLength: 60,
  usersMin: 1,
  usersMax: 1_000_000,
  hoursCount: 24,
} as const;

const STRICT_INTEGER_PATTERN = /^[+-]?\d+$/;
const STRICT_NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function createEmptyWorkloadDraft(): WorkloadDraft {
  return {
    workloadName: "",
    users: "",
    hourlyTraffic: Array.from({ length: WORKLOAD_LIMITS.hoursCount }, () => ""),
    storageGB: "",
    monthlyDataTransferGB: "",
    needsOSControl: "",
    mustStayOnCampus: "",
  };
}

export function validateWorkloadName(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Workload name is required.";
  }
  if (trimmed.length < WORKLOAD_LIMITS.nameMinLength) {
    return `Workload name must be at least ${WORKLOAD_LIMITS.nameMinLength} characters.`;
  }
  if (trimmed.length > WORKLOAD_LIMITS.nameMaxLength) {
    return `Workload name must be ${WORKLOAD_LIMITS.nameMaxLength} characters or fewer.`;
  }
  return undefined;
}

export function validateUsers(raw: string): {
  error?: string;
  value?: number;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: "Number of users is required." };
  }
  if (!STRICT_NUMBER_PATTERN.test(trimmed)) {
    return { error: "Enter a valid whole number between 1 and 1,000,000." };
  }
  if (!STRICT_INTEGER_PATTERN.test(trimmed)) {
    return { error: "Number of users must be a positive whole integer." };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    return { error: "Number of users is outside the supported integer range." };
  }
  if (parsed === 0) {
    return { error: "Number of users must be at least 1 (cannot be 0)." };
  }
  if (parsed < WORKLOAD_LIMITS.usersMin) {
    return { error: "Number of users cannot be negative; minimum is 1." };
  }
  if (parsed > WORKLOAD_LIMITS.usersMax) {
    return { error: "Number of users cannot exceed 1,000,000." };
  }

  return { value: parsed };
}

export function validateNonNegativeMetric(
  raw: string,
  label: string,
  unit: string
): { error?: string; value?: number } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: `${label} is required.` };
  }
  if (!STRICT_NUMBER_PATTERN.test(trimmed)) {
    return { error: `Enter a valid non-negative number in ${unit}.` };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { error: `Enter a valid finite number in ${unit}.` };
  }
  if (parsed < 0) {
    return { error: `${label} cannot be negative.` };
  }

  return { value: parsed };
}

export function validateHourTrafficValue(raw: string): {
  error?: string;
  value?: number;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: "Required" };
  }
  if (!STRICT_NUMBER_PATTERN.test(trimmed)) {
    return { error: "Invalid number" };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { error: "Invalid number" };
  }
  if (parsed < 0) {
    return { error: "Cannot be negative" };
  }

  return { value: parsed };
}

export function validateYesNoChoice(
  choice: YesNoChoice,
  promptMessage: string
): { error?: string; value?: boolean } {
  if (choice === "yes") return { value: true };
  if (choice === "no") return { value: false };
  return { error: promptMessage };
}

export function validateHourlyTrafficArray(rawHours: string[]): {
  error?: string;
  hourlyErrors: Record<number, string>;
  values?: number[];
  firstInvalidHour?: number;
} {
  if (rawHours.length !== WORKLOAD_LIMITS.hoursCount) {
    return {
      error: `Traffic curve must contain exactly ${WORKLOAD_LIMITS.hoursCount} hourly values (received ${rawHours.length}).`,
      hourlyErrors: {},
    };
  }

  const hourlyErrors: Record<number, string> = {};
  const values: number[] = [];
  const missingHours: string[] = [];
  const negativeHours: string[] = [];
  const invalidHours: string[] = [];
  let firstInvalidHour: number | undefined;

  for (let hour = 0; hour < WORKLOAD_LIMITS.hoursCount; hour++) {
    const result = validateHourTrafficValue(rawHours[hour] ?? "");
    if (result.error !== undefined || result.value === undefined) {
      if (firstInvalidHour === undefined) {
        firstInvalidHour = hour;
      }
      hourlyErrors[hour] = result.error ?? "Invalid";
      const label = formatHourLabel(hour);
      if (result.error === "Required") missingHours.push(label);
      else if (result.error === "Cannot be negative") negativeHours.push(label);
      else invalidHours.push(label);
    } else {
      values.push(result.value);
    }
  }

  if (Object.keys(hourlyErrors).length > 0) {
    const parts: string[] = [];
    if (missingHours.length > 0) {
      parts.push(
        `${missingHours.length} missing (${missingHours.slice(0, 4).join(", ")}${missingHours.length > 4 ? "…" : ""})`
      );
    }
    if (negativeHours.length > 0) {
      parts.push(
        `${negativeHours.length} negative (${negativeHours.slice(0, 4).join(", ")}${negativeHours.length > 4 ? "…" : ""})`
      );
    }
    if (invalidHours.length > 0) {
      parts.push(
        `${invalidHours.length} invalid (${invalidHours.slice(0, 4).join(", ")}${invalidHours.length > 4 ? "…" : ""})`
      );
    }
    return {
      error: `Fix the 24-hour traffic curve: ${parts.join("; ")}.`,
      hourlyErrors,
      firstInvalidHour,
    };
  }

  return { hourlyErrors: {}, values };
}

export function validateWorkloadDraft(
  draft: WorkloadDraft
): WorkloadValidationResult {
  const fieldErrors: Partial<Record<WorkloadFieldKey, string>> = {};
  const summary: ValidationSummaryItem[] = [];

  const nameError = validateWorkloadName(draft.workloadName);
  if (nameError) {
    fieldErrors.workloadName = nameError;
    summary.push({
      field: "workloadName",
      targetId: "workload-name",
      label: "Workload Name",
      message: nameError,
    });
  }

  const usersResult = validateUsers(draft.users);
  if (usersResult.error) {
    fieldErrors.users = usersResult.error;
    summary.push({
      field: "users",
      targetId: "workload-users",
      label: "Number of Users",
      message: usersResult.error,
    });
  }

  const trafficResult = validateHourlyTrafficArray(draft.hourlyTraffic);
  if (trafficResult.error) {
    fieldErrors.hourlyTraffic = trafficResult.error;
    const targetHour = trafficResult.firstInvalidHour ?? 0;
    summary.push({
      field: "hourlyTraffic",
      targetId: `traffic-hour-${String(targetHour).padStart(2, "0")}`,
      label: "24-Hour Traffic Curve",
      message: trafficResult.error,
    });
  }

  const storageResult = validateNonNegativeMetric(
    draft.storageGB,
    "Storage requirement",
    "GB"
  );
  if (storageResult.error) {
    fieldErrors.storageGB = storageResult.error;
    summary.push({
      field: "storageGB",
      targetId: "workload-storage",
      label: "Storage Requirement",
      message: storageResult.error,
    });
  }

  const transferResult = validateNonNegativeMetric(
    draft.monthlyDataTransferGB,
    "Outbound data transfer",
    "GB/month"
  );
  if (transferResult.error) {
    fieldErrors.monthlyDataTransferGB = transferResult.error;
    summary.push({
      field: "monthlyDataTransferGB",
      targetId: "workload-transfer",
      label: "Monthly Data Transfer",
      message: transferResult.error,
    });
  }

  const osResult = validateYesNoChoice(
    draft.needsOSControl,
    "Please select whether you need operating-system-level control."
  );
  if (osResult.error) {
    fieldErrors.needsOSControl = osResult.error;
    summary.push({
      field: "needsOSControl",
      targetId: "os-control-yes",
      label: "OS-Level Control",
      message: osResult.error,
    });
  }

  const campusResult = validateYesNoChoice(
    draft.mustStayOnCampus,
    "Please select whether your data must remain on the college campus."
  );
  if (campusResult.error) {
    fieldErrors.mustStayOnCampus = campusResult.error;
    summary.push({
      field: "mustStayOnCampus",
      targetId: "campus-residency-yes",
      label: "Campus Data Residency",
      message: campusResult.error,
    });
  }

  if (
    summary.length > 0 ||
    usersResult.value === undefined ||
    trafficResult.values === undefined ||
    storageResult.value === undefined ||
    transferResult.value === undefined ||
    osResult.value === undefined ||
    campusResult.value === undefined
  ) {
    return {
      valid: false,
      fieldErrors,
      hourlyErrors: trafficResult.hourlyErrors,
      summary,
    };
  }

  const data: WorkloadInput = {
    workloadName: draft.workloadName.trim(),
    users: usersResult.value,
    hourlyTraffic: trafficResult.values,
    storageGB: storageResult.value,
    monthlyDataTransferGB: transferResult.value,
    needsOSControl: osResult.value,
    mustStayOnCampus: campusResult.value,
  };

  return {
    valid: true,
    data,
    fieldErrors: {},
    hourlyErrors: {},
    summary: [],
  };
}

/**
 * Validates an arbitrary JSON request body for REST APIs (`POST /api/estimate`,
 * `POST /api/scenarios`) by normalizing primitives into `WorkloadDraft` without
 * coercing invalid types or missing values.
 */
export function validateWorkloadJsonPayload(
  payload: unknown
): WorkloadValidationResult {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      valid: false,
      fieldErrors: { workloadName: "Request body must be a JSON object." },
      hourlyErrors: {},
      summary: [
        {
          field: "workloadName",
          targetId: "workload-name",
          label: "Payload",
          message: "Request body must be a JSON object.",
        },
      ],
    };
  }

  const obj = payload as Record<string, unknown>;

  const toText = (val: unknown): string => {
    if (typeof val === "string") return val;
    if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NaN";
    return "";
  };

  const toBoolChoice = (val: unknown): YesNoChoice => {
    if (val === true || val === "yes") return "yes";
    if (val === false || val === "no") return "no";
    return "";
  };

  const rawHours = Array.isArray(obj.hourlyTraffic)
    ? obj.hourlyTraffic.map((item) => toText(item))
    : [];

  const draft: WorkloadDraft = {
    workloadName: typeof obj.workloadName === "string" ? obj.workloadName : "",
    users: toText(obj.users),
    hourlyTraffic: rawHours,
    storageGB: toText(obj.storageGB),
    monthlyDataTransferGB: toText(obj.monthlyDataTransferGB),
    needsOSControl: toBoolChoice(obj.needsOSControl),
    mustStayOnCampus: toBoolChoice(obj.mustStayOnCampus),
  };

  return validateWorkloadDraft(draft);
}
