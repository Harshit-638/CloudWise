"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircleIcon,
  CalculatorIcon,
  CheckCircleIcon,
  RotateCcwIcon,
} from "@/components/Icons";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { runFullEstimate } from "@/lib/engine/estimate";
import {
  createEmptyWorkloadDraft,
  validateWorkloadDraft,
  WORKLOAD_LIMITS,
} from "@/lib/validation/workload";
import {
  cloneTemplateDraft,
  getWorkloadTemplate,
  WORKLOAD_TEMPLATES,
} from "@/lib/workload-templates";
import type { FullEstimateResponse } from "@/types/estimate";
import type {
  WorkloadDraft,
  WorkloadFieldKey,
  WorkloadInput,
  WorkloadTemplateId,
  YesNoChoice,
} from "@/types/workload";
import { EstimateResults } from "./EstimateResults";
import {
  TRAFFIC_SHAPES,
  TrafficCurveInput,
  type TrafficShapeId,
} from "./TrafficCurveInput";
import { WorkloadReview } from "./WorkloadReview";

const DEFAULT_SHAPE_ID: TrafficShapeId = "steady";

function createInitialFormDraft(): WorkloadDraft {
  const base = createEmptyWorkloadDraft();
  const defaultShape = TRAFFIC_SHAPES.find((s) => s.id === DEFAULT_SHAPE_ID);
  if (defaultShape?.hours) {
    base.hourlyTraffic = [...defaultShape.hours];
  }
  return base;
}

function draftsEqual(a: WorkloadDraft, b: WorkloadDraft): boolean {
  return (
    a.workloadName === b.workloadName &&
    a.users === b.users &&
    a.storageGB === b.storageGB &&
    a.monthlyDataTransferGB === b.monthlyDataTransferGB &&
    a.needsOSControl === b.needsOSControl &&
    a.mustStayOnCampus === b.mustStayOnCampus &&
    a.hourlyTraffic.length === b.hourlyTraffic.length &&
    a.hourlyTraffic.every((val, i) => val === b.hourlyTraffic[i])
  );
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function WorkloadForm() {
  const [draft, setDraft] = useState<WorkloadDraft>(createInitialFormDraft);
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<WorkloadTemplateId | null>(null);
  const [trafficShape, setTrafficShape] =
    useState<TrafficShapeId>(DEFAULT_SHAPE_ID);
  const [customHoursOpen, setCustomHoursOpen] = useState(false);
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<WorkloadFieldKey, boolean>>
  >({});
  const [touchedHours, setTouchedHours] = useState<Record<number, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submittedWorkload, setSubmittedWorkload] =
    useState<WorkloadInput | null>(null);
  const [submittedOriginLabel, setSubmittedOriginLabel] = useState<
    string | null
  >(null);
  const [estimateResult, setEstimateResult] =
    useState<FullEstimateResponse | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);

  const validation = useMemo(() => validateWorkloadDraft(draft), [draft]);

  const livePreviewEstimate = useMemo(() => {
    if (!validation.valid || !validation.data) return null;
    try {
      return runFullEstimate(validation.data);
    } catch {
      return null;
    }
  }, [validation]);

  const activeTemplate = selectedTemplateId
    ? getWorkloadTemplate(selectedTemplateId)
    : undefined;
  const isTemplateModified = Boolean(
    activeTemplate && !draftsEqual(draft, activeTemplate.draft)
  );

  const showFieldError = (field: WorkloadFieldKey): string | undefined => {
    if (!submitAttempted && !touchedFields[field]) return undefined;
    return validation.fieldErrors[field];
  };

  const clearSubmissionOutputs = () => {
    setSubmittedWorkload(null);
    setEstimateResult(null);
    setApiError(null);
  };

  const handleTemplateSelect = (templateId: WorkloadTemplateId) => {
    const cloned = cloneTemplateDraft(templateId);
    if (!cloned) return;
    setDraft(cloned);
    setSelectedTemplateId(templateId);
    setTrafficShape("custom");
    setCustomHoursOpen(false);
    setTouchedFields({});
    setTouchedHours({});
    setSubmitAttempted(false);
    setSubmittedOriginLabel(null);
    clearSubmissionOutputs();
  };

  const handleReset = () => {
    setDraft(createInitialFormDraft());
    setSelectedTemplateId(null);
    setTrafficShape(DEFAULT_SHAPE_ID);
    setCustomHoursOpen(false);
    setTouchedFields({});
    setTouchedHours({});
    setSubmitAttempted(false);
    setSubmittedOriginLabel(null);
    clearSubmissionOutputs();
  };

  const updateField = <K extends keyof WorkloadDraft>(
    key: K,
    value: WorkloadDraft[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    clearSubmissionOutputs();
  };

  const markFieldTouched = (field: WorkloadFieldKey) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
  };

  const handleSelectTrafficShape = (shapeId: TrafficShapeId) => {
    setTrafficShape(shapeId);
    const preset = TRAFFIC_SHAPES.find((s) => s.id === shapeId);
    if (shapeId === "custom") {
      setCustomHoursOpen(true);
      return;
    }
    if (preset?.hours) {
      setDraft((prev) => ({
        ...prev,
        hourlyTraffic: [...preset.hours!],
      }));
      setTouchedHours({});
      setCustomHoursOpen(false);
      clearSubmissionOutputs();
    }
  };

  const handleToggleCustomHours = () => {
    setCustomHoursOpen((prev) => {
      const next = !prev;
      if (next) {
        setTrafficShape("custom");
      }
      return next;
    });
  };

  const handleHourChange = (hour: number, value: string) => {
    setTrafficShape("custom");
    setDraft((prev) => {
      const next = [...prev.hourlyTraffic];
      next[hour] = value;
      return { ...prev, hourlyTraffic: next };
    });
    clearSubmissionOutputs();
  };

  const handleHourBlur = (hour: number) => {
    setTouchedHours((prev) => ({ ...prev, [hour]: true }));
  };

  const handleClearAllHours = () => {
    setTrafficShape("custom");
    setCustomHoursOpen(true);
    setDraft((prev) => ({
      ...prev,
      hourlyTraffic: Array.from(
        { length: WORKLOAD_LIMITS.hoursCount },
        () => ""
      ),
    }));
    setTouchedHours({});
    clearSubmissionOutputs();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);
    setApiError(null);

    if (!validation.valid || !validation.data) {
      clearSubmissionOutputs();
      if (validation.fieldErrors.hourlyTraffic) {
        setCustomHoursOpen(true);
      }
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
      return;
    }

    const originLabel = activeTemplate
      ? isTemplateModified
        ? `Customized from ${activeTemplate.name}`
        : `${activeTemplate.name} preset`
      : "Custom configuration";

    setSubmittedWorkload(validation.data);
    setSubmittedOriginLabel(originLabel);
    setIsEstimating(true);

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const payload = (await response.json()) as
        | FullEstimateResponse
        | { error?: string };

      if (!response.ok || !("costEstimate" in payload)) {
        setApiError(
          "error" in payload && payload.error
            ? payload.error
            : "Unable to compute cost estimate right now."
        );
        setEstimateResult(null);
        return;
      }

      setEstimateResult(payload);
      requestAnimationFrame(() => {
        reviewRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch {
      setApiError("Network error while calculating your estimate.");
      setEstimateResult(null);
    } finally {
      setIsEstimating(false);
    }
  };

  const jumpToField = (targetId: string) => {
    if (targetId.startsWith("traffic-hour-")) {
      setCustomHoursOpen(true);
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.focus();
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  };

  const nameError = showFieldError("workloadName");
  const usersError = showFieldError("users");
  const hasTouchedHourError = Object.keys(touchedHours).some((h) =>
    Boolean(validation.hourlyErrors[Number(h)])
  );
  const trafficError =
    submitAttempted || hasTouchedHourError
      ? validation.fieldErrors.hourlyTraffic
      : undefined;
  const storageError = showFieldError("storageGB");
  const transferError = showFieldError("monthlyDataTransferGB");
  const osError = showFieldError("needsOSControl");
  const campusError = showFieldError("mustStayOnCampus");

  const showErrorSummary = submitAttempted && validation.summary.length > 0;

  return (
    <div className="space-y-8">
      {/* Desktop Two-Column Split: Form Left + Sticky Live Preview Right */}
      <div className="no-print grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left: Workload Form */}
        <section
          aria-labelledby="workload-form-heading"
          className="no-print card-surface min-w-0 rounded-xl border border-border-subtle bg-surface"
        >
          {/* Template Preset Bar */}
          <div className="border-b border-border-subtle bg-surface-muted px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="templates-heading"
                    className="text-sm font-semibold text-foreground"
                  >
                    Quick-start templates
                  </h2>
                  {activeTemplate ? (
                    <StatusBadge tone="accent">
                      {isTemplateModified
                        ? `Modified: ${activeTemplate.name}`
                        : `Loaded: ${activeTemplate.name}`}
                    </StatusBadge>
                  ) : null}
                </div>
                <p className="text-xs text-foreground-secondary">
                  Choose a starter profile or enter your workload below.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {WORKLOAD_TEMPLATES.map((template) => {
                  const isSelected = selectedTemplateId === template.id;
                  const shortUsers =
                    template.id === "college-erp" ? "3.5k users" : "12k users";
                  return (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => handleTemplateSelect(template.id)}
                      aria-pressed={isSelected}
                      className={`min-h-11 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-surface text-foreground hover:bg-surface-muted"
                      }`}
                    >
                      {template.name} ({shortUsers})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="divide-y divide-border-subtle"
          >
            {showErrorSummary ? (
              <div className="px-5 pt-5 sm:px-6">
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  aria-labelledby="error-summary-heading"
                  className="rounded-lg border border-error/40 bg-error-soft p-4 focus:outline-2 focus:outline-error"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-error" />
                    <div className="min-w-0 flex-1">
                      <h3
                        id="error-summary-heading"
                        className="text-sm font-semibold text-error"
                      >
                        Fix {validation.summary.length}{" "}
                        {validation.summary.length === 1 ? "issue" : "issues"}{" "}
                        before calculating
                      </h3>
                      <ul className="mt-2 space-y-1 text-xs">
                        {validation.summary.map((item) => (
                          <li key={item.field}>
                            <button
                              type="button"
                              onClick={() => jumpToField(item.targetId)}
                              className="text-left font-medium text-foreground underline decoration-error/60 underline-offset-2 hover:text-error"
                            >
                              {item.label}: {item.message}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Group 1: Workload Details */}
            <div className="space-y-4 p-5 sm:p-6">
              <h2
                id="workload-form-heading"
                className="text-sm font-semibold text-foreground"
              >
                1. Workload details
              </h2>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="workload-name"
                    className="block text-sm font-medium text-foreground"
                  >
                    Workload name{" "}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <p
                    id="workload-name-help"
                    className="mt-0.5 text-xs text-foreground-muted md:min-h-8"
                  >
                    3 to 60 characters identifying this workload.
                  </p>
                  <input
                    id="workload-name"
                    name="workloadName"
                    type="text"
                    required
                    minLength={WORKLOAD_LIMITS.nameMinLength}
                    maxLength={WORKLOAD_LIMITS.nameMaxLength}
                    value={draft.workloadName}
                    onChange={(e) =>
                      updateField("workloadName", e.target.value)
                    }
                    onBlur={() => markFieldTouched("workloadName")}
                    aria-invalid={nameError ? "true" : "false"}
                    aria-describedby={
                      nameError
                        ? "workload-name-error workload-name-help"
                        : "workload-name-help"
                    }
                    placeholder="e.g., Customer Billing Portal"
                    className={`mt-1.5 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-base text-foreground placeholder:text-foreground-muted/60 sm:text-sm ${
                      nameError
                        ? "border-error bg-error-soft/30"
                        : "border-border"
                    }`}
                  />
                  {nameError ? (
                    <p
                      id="workload-name-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error"
                    >
                      <AlertCircleIcon className="size-3.5 shrink-0" />
                      <span>{nameError}</span>
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="workload-users"
                    className="block text-sm font-medium text-foreground"
                  >
                    Number of users{" "}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <p
                    id="workload-users-help"
                    className="mt-0.5 text-xs text-foreground-muted md:min-h-8"
                  >
                    Estimated monthly active users
                  </p>
                  <input
                    id="workload-users"
                    name="users"
                    type="text"
                    inputMode="numeric"
                    required
                    value={draft.users}
                    onChange={(e) => updateField("users", e.target.value)}
                    onBlur={() => markFieldTouched("users")}
                    aria-invalid={usersError ? "true" : "false"}
                    aria-describedby={
                      usersError
                        ? "workload-users-error workload-users-help"
                        : "workload-users-help"
                    }
                    placeholder="e.g., 2500"
                    className={`mt-1.5 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 font-mono text-base tabular-nums text-foreground placeholder:text-foreground-muted/60 sm:text-sm ${
                      usersError
                        ? "border-error bg-error-soft/30"
                        : "border-border"
                    }`}
                  />
                  {usersError ? (
                    <p
                      id="workload-users-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error"
                    >
                      <AlertCircleIcon className="size-3.5 shrink-0" />
                      <span>{usersError}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Group 2: Traffic Pattern */}
            <div className="space-y-3 p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-foreground">
                2. Traffic pattern
              </h2>
              <TrafficCurveInput
                values={draft.hourlyTraffic}
                selectedShape={trafficShape}
                customOpen={customHoursOpen}
                onSelectShape={handleSelectTrafficShape}
                onToggleCustom={handleToggleCustomHours}
                hourlyErrors={validation.hourlyErrors}
                sectionError={trafficError}
                submitAttempted={submitAttempted}
                touchedHours={touchedHours}
                onHourChange={handleHourChange}
                onHourBlur={handleHourBlur}
                onClearAllHours={handleClearAllHours}
              />
            </div>

            {/* Group 3: Storage and Data Transfer */}
            <div className="space-y-4 p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-foreground">
                3. Storage and data transfer
              </h2>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="workload-storage"
                    className="block text-sm font-medium text-foreground"
                  >
                    Storage requirement (GB){" "}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <p
                    id="workload-storage-help"
                    className="mt-0.5 text-xs text-foreground-muted"
                  >
                    Billed at ₹2/GB/month across all five models.
                  </p>
                  <input
                    id="workload-storage"
                    name="storageGB"
                    type="text"
                    inputMode="decimal"
                    required
                    value={draft.storageGB}
                    onChange={(e) => updateField("storageGB", e.target.value)}
                    onBlur={() => markFieldTouched("storageGB")}
                    aria-invalid={storageError ? "true" : "false"}
                    aria-describedby={
                      storageError
                        ? "workload-storage-error workload-storage-help"
                        : "workload-storage-help"
                    }
                    placeholder="e.g., 150"
                    className={`mt-1.5 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 font-mono text-base tabular-nums text-foreground placeholder:text-foreground-muted/60 sm:text-sm ${
                      storageError
                        ? "border-error bg-error-soft/30"
                        : "border-border"
                    }`}
                  />
                  {storageError ? (
                    <p
                      id="workload-storage-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error"
                    >
                      <AlertCircleIcon className="size-3.5 shrink-0" />
                      <span>{storageError}</span>
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="workload-transfer"
                    className="block text-sm font-medium text-foreground"
                  >
                    Monthly outbound data transfer (GB/month){" "}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <p
                    id="workload-transfer-help"
                    className="mt-0.5 text-xs text-foreground-muted"
                  >
                    Billed at ₹5/GB outbound across all five models.
                  </p>
                  <input
                    id="workload-transfer"
                    name="monthlyDataTransferGB"
                    type="text"
                    inputMode="decimal"
                    required
                    value={draft.monthlyDataTransferGB}
                    onChange={(e) =>
                      updateField("monthlyDataTransferGB", e.target.value)
                    }
                    onBlur={() => markFieldTouched("monthlyDataTransferGB")}
                    aria-invalid={transferError ? "true" : "false"}
                    aria-describedby={
                      transferError
                        ? "workload-transfer-error workload-transfer-help"
                        : "workload-transfer-help"
                    }
                    placeholder="e.g., 500"
                    className={`mt-1.5 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 font-mono text-base tabular-nums text-foreground placeholder:text-foreground-muted/60 sm:text-sm ${
                      transferError
                        ? "border-error bg-error-soft/30"
                        : "border-border"
                    }`}
                  />
                  {transferError ? (
                    <p
                      id="workload-transfer-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error"
                    >
                      <AlertCircleIcon className="size-3.5 shrink-0" />
                      <span>{transferError}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Group 4: Infrastructure Preferences */}
            <div className="space-y-4 p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-foreground">
                4. Infrastructure preferences
              </h2>

              <div className="grid gap-5 md:grid-cols-2">
                <fieldset
                  role="radiogroup"
                  aria-required="true"
                  aria-invalid={osError ? "true" : "false"}
                  aria-describedby={osError ? "os-control-error" : undefined}
                  className={`rounded-lg border p-4 ${
                    osError
                      ? "border-error bg-error-soft/30"
                      : "border-border-subtle bg-surface-muted"
                  }`}
                >
                  <legend className="px-1 text-sm font-medium text-foreground">
                    Do you need operating-system-level control?{" "}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </legend>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { value: "yes", label: "Yes", id: "os-control-yes" },
                        { value: "no", label: "No", id: "os-control-no" },
                      ] as const
                    ).map((option) => (
                      <label
                        key={option.value}
                        htmlFor={option.id}
                        className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                          draft.needsOSControl === option.value
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        <input
                          id={option.id}
                          type="radio"
                          name="needsOSControl"
                          value={option.value}
                          checked={draft.needsOSControl === option.value}
                          onChange={(e) => {
                            updateField(
                              "needsOSControl",
                              e.target.value as YesNoChoice
                            );
                            markFieldTouched("needsOSControl");
                          }}
                          className="size-4 accent-accent"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                  {osError ? (
                    <p
                      id="os-control-error"
                      className="mt-2 flex items-center gap-1.5 text-xs font-medium text-error"
                    >
                      <AlertCircleIcon className="size-3.5 shrink-0" />
                      <span>{osError}</span>
                    </p>
                  ) : null}
                </fieldset>

                <fieldset
                  role="radiogroup"
                  aria-required="true"
                  aria-invalid={campusError ? "true" : "false"}
                  aria-describedby={
                    campusError ? "campus-residency-error" : undefined
                  }
                  className={`rounded-lg border p-4 ${
                    campusError
                      ? "border-error bg-error-soft/30"
                      : "border-border-subtle bg-surface-muted"
                  }`}
                >
                  <legend className="px-1 text-sm font-medium text-foreground">
                    Must your data stay on-premises?{" "}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </legend>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          value: "yes",
                          label: "Yes",
                          id: "campus-residency-yes",
                        },
                        {
                          value: "no",
                          label: "No",
                          id: "campus-residency-no",
                        },
                      ] as const
                    ).map((option) => (
                      <label
                        key={option.value}
                        htmlFor={option.id}
                        className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                          draft.mustStayOnCampus === option.value
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        <input
                          id={option.id}
                          type="radio"
                          name="mustStayOnCampus"
                          value={option.value}
                          checked={draft.mustStayOnCampus === option.value}
                          onChange={(e) => {
                            updateField(
                              "mustStayOnCampus",
                              e.target.value as YesNoChoice
                            );
                            markFieldTouched("mustStayOnCampus");
                          }}
                          className="size-4 accent-accent"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                  {campusError ? (
                    <p
                      id="campus-residency-error"
                      className="mt-2 flex items-center gap-1.5 text-xs font-medium text-error"
                    >
                      <AlertCircleIcon className="size-3.5 shrink-0" />
                      <span>{campusError}</span>
                    </p>
                  ) : null}
                </fieldset>
              </div>
            </div>

            {/* Single Bottom Form Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 bg-surface-muted px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
              >
                <RotateCcwIcon className="size-4" />
                <span>Reset</span>
              </button>
              <button
                type="submit"
                disabled={isEstimating}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                <CalculatorIcon className="size-4" />
                <span>
                  {isEstimating ? "Calculating..." : "Calculate Estimate"}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* Right: Sticky Live Estimate Preview */}
        <aside
          aria-label="Live cost estimate preview"
          className="no-print card-surface rounded-xl border border-border-subtle bg-surface p-5 lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <p className="text-xs font-medium text-foreground-muted">
                Live estimate preview
              </p>
              <h2 className="text-sm font-semibold text-foreground">
                {draft.workloadName.trim() || "Untitled workload"}
              </h2>
            </div>
            <StatusBadge tone={livePreviewEstimate ? "success" : "neutral"}>
              {livePreviewEstimate ? "Live" : "Incomplete"}
            </StatusBadge>
          </div>

          {livePreviewEstimate ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-border-subtle bg-surface-muted p-4">
                <p className="text-xs text-foreground-muted">
                  Recommended: {livePreviewEstimate.recommendation.recommendedServiceModel}
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {formatInr(
                    livePreviewEstimate.recommendation.estimatedMonthlyTotalInr
                  )}
                  <span className="text-xs font-normal text-foreground-muted">
                    /month
                  </span>
                </p>
                <p className="mt-1 text-xs text-foreground-secondary">
                  Deployment:{" "}
                  <span className="font-medium text-foreground">
                    {
                      livePreviewEstimate.recommendation
                        .recommendedDeploymentModel
                    }
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">
                  720-hour monthly options
                </p>
                <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle">
                  {livePreviewEstimate.costEstimate.models.map((model) => {
                    const isBest =
                      model.modelId ===
                      livePreviewEstimate.costEstimate.cheapestOverall.modelId;
                    return (
                      <li
                        key={model.modelId}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span
                          className={
                            isBest
                              ? "font-semibold text-success"
                              : "text-foreground-secondary"
                          }
                        >
                          {model.modelName}
                        </span>
                        <span className="font-mono font-medium tabular-nums text-foreground">
                          {formatInr(model.totalMonthlyInr)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface-muted px-3.5 py-2.5 text-xs text-foreground-secondary">
                Mixed Reserved + Burst:{" "}
                <strong className="font-mono tabular-nums text-foreground">
                  {formatInr(
                    livePreviewEstimate.costEstimate.mixedPlan.totalMonthlyInr
                  )}
                  /mo
                </strong>{" "}
                · Lag hours:{" "}
                <strong className="font-mono tabular-nums text-foreground">
                  {livePreviewEstimate.elasticity.underProvisionedHours.length}h
                </strong>
              </div>

              <p className="text-[11px] leading-4 text-foreground-muted">
                Click <strong className="text-foreground">Calculate Estimate</strong>{" "}
                for full breakdowns, PDF export, and sharing.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3 text-xs leading-5 text-foreground-secondary">
              <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-border bg-surface-muted p-3.5">
                <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-accent" />
                <p>
                  Complete the required workload fields (or select a quick-start
                  template) to preview live monthly costs here.
                </p>
              </div>
              <ul className="space-y-1 text-foreground-muted">
                {validation.summary.slice(0, 4).map((item) => (
                  <li key={item.field}>· Missing {item.label.toLowerCase()}</li>
                ))}
                {validation.summary.length > 4 ? (
                  <li>
                    · And {validation.summary.length - 4} more fields required
                  </li>
                ) : null}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Full Submitted Estimate Results */}
      <div ref={reviewRef} className="print-compact-gap space-y-6">
        {apiError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-error/40 bg-error-soft p-4 text-sm font-medium text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
            <span>{apiError}</span>
          </div>
        ) : null}

        {submittedWorkload && estimateResult ? (
          <>
            <EstimateResults estimate={estimateResult} />
            <WorkloadReview
              workload={submittedWorkload}
              templateOriginLabel={submittedOriginLabel}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
