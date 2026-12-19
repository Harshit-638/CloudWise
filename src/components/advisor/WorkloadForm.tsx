"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircleIcon,
  CalculatorIcon,
  CheckCircleIcon,
  RotateCcwIcon,
} from "@/components/Icons";
import {
  cloneTemplateDraft,
  getWorkloadTemplate,
  SYNTHETIC_DATA_DISCLAIMER,
  WORKLOAD_TEMPLATES,
} from "@/lib/workload-templates";
import {
  createEmptyWorkloadDraft,
  validateWorkloadDraft,
  WORKLOAD_LIMITS,
} from "@/lib/validation/workload";
import type { FullEstimateResponse } from "@/types/estimate";
import type {
  WorkloadDraft,
  WorkloadFieldKey,
  WorkloadInput,
  WorkloadTemplateId,
  YesNoChoice,
} from "@/types/workload";
import { EstimateResults } from "./EstimateResults";
import { TrafficCurveInput } from "./TrafficCurveInput";
import { WorkloadReview } from "./WorkloadReview";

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

export function WorkloadForm() {
  const [draft, setDraft] = useState<WorkloadDraft>(createEmptyWorkloadDraft);
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<WorkloadTemplateId | null>(null);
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
    setTouchedFields({});
    setTouchedHours({});
    setSubmitAttempted(false);
    setSubmittedOriginLabel(null);
    clearSubmissionOutputs();
  };

  const handleReset = () => {
    setDraft(createEmptyWorkloadDraft());
    setSelectedTemplateId(null);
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

  const handleHourChange = (hour: number, value: string) => {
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
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
      return;
    }

    const originLabel = activeTemplate
      ? isTemplateModified
        ? `Customised from ${activeTemplate.name} template`
        : `${activeTemplate.name} synthetic template`
      : "Custom workload";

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
            : "Unable to compute estimate from API."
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
      setApiError("Network error while calling /api/estimate.");
      setEstimateResult(null);
    } finally {
      setIsEstimating(false);
    }
  };

  const jumpToField = (targetId: string) => {
    const el = document.getElementById(targetId);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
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
      {/* Workload Templates Section */}
      <section
        aria-labelledby="templates-heading"
        className="no-print card-surface rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="templates-heading"
              className="text-base font-bold text-foreground"
            >
              Workload Templates (Optional Quick Start)
            </h2>
            <p className="text-xs leading-5 text-foreground-muted">
              Load an illustrative sample workload and edit any field or hourly
              value freely.
            </p>
          </div>
          {activeTemplate ? (
            <span className="self-start rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent sm:self-auto">
              {isTemplateModified
                ? `Modified: ${activeTemplate.name}`
                : `Loaded: ${activeTemplate.name}`}
            </span>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {WORKLOAD_TEMPLATES.map((template) => {
            const isSelected = selectedTemplateId === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => handleTemplateSelect(template.id)}
                aria-pressed={isSelected}
                className={`flex flex-col rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-accent bg-accent-soft/45"
                    : "border-border-subtle bg-surface-muted/40 hover:border-accent/60 hover:bg-surface-muted"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">
                    {template.name}
                  </span>
                  <span className="rounded bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-foreground-muted">
                    {Number(template.draft.users).toLocaleString("en-IN")} users
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-accent">
                  {template.category}
                </p>
                <p className="mt-1.5 text-xs leading-5 text-foreground-muted">
                  {template.summary}
                </p>
              </button>
            );
          })}
        </div>

        <p className="mt-3 rounded-lg border border-border-subtle bg-surface-muted px-3 py-2 text-[11px] leading-4 text-foreground-muted">
          <strong className="font-semibold text-foreground">
            Synthetic Sample Notice:
          </strong>{" "}
          {SYNTHETIC_DATA_DISCLAIMER}
        </p>
      </section>

      {/* Main Workload Input Form */}
      <section
        aria-labelledby="workload-form-heading"
        className="no-print card-surface rounded-2xl border border-border-subtle bg-surface p-5 sm:p-8"
      >
        <div className="mb-6 flex flex-col gap-2 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="workload-form-heading"
              className="text-lg font-bold tracking-tight text-foreground"
            >
              Workload Specification Form
            </h2>
            <p className="text-xs text-foreground-muted">
              All fields marked with{" "}
              <span className="font-semibold text-error">*</span> are required.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted sm:self-auto"
          >
            <RotateCcwIcon className="size-3.5" />
            <span>Reset Form</span>
          </button>
        </div>

        {showErrorSummary ? (
          <div
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            aria-labelledby="error-summary-heading"
            className="mb-6 rounded-xl border border-error/50 bg-error-soft p-4 focus:outline-2 focus:outline-error"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircleIcon className="mt-0.5 size-5 shrink-0 text-error" />
              <div className="min-w-0 flex-1">
                <h3
                  id="error-summary-heading"
                  className="text-sm font-bold text-error"
                >
                  Please fix {validation.summary.length}{" "}
                  {validation.summary.length === 1 ? "issue" : "issues"} before
                  continuing
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {validation.summary.map((item) => (
                    <li key={item.field}>
                      <button
                        type="button"
                        onClick={() => jumpToField(item.targetId)}
                        className="text-left font-medium text-foreground underline decoration-error/60 underline-offset-2 hover:text-error"
                      >
                        <span className="font-semibold">{item.label}:</span>{" "}
                        {item.message}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Workload Name & Number of Users */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* A. Workload Name */}
            <div>
              <label
                htmlFor="workload-name"
                className="block text-sm font-semibold text-foreground"
              >
                Workload Name{" "}
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              </label>
              <p
                id="workload-name-help"
                className="mt-0.5 text-xs text-foreground-muted"
              >
                Enter 3 to 60 characters describing your application.
              </p>
              <input
                id="workload-name"
                name="workloadName"
                type="text"
                required
                minLength={WORKLOAD_LIMITS.nameMinLength}
                maxLength={WORKLOAD_LIMITS.nameMaxLength}
                value={draft.workloadName}
                onChange={(e) => updateField("workloadName", e.target.value)}
                onBlur={() => markFieldTouched("workloadName")}
                aria-invalid={nameError ? "true" : "false"}
                aria-describedby={
                  nameError
                    ? "workload-name-error workload-name-help"
                    : "workload-name-help"
                }
                placeholder="e.g., Campus Student Portal"
                className={`mt-2 min-h-12 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-base text-foreground placeholder:text-foreground-muted/60 ${
                  nameError ? "border-error bg-error-soft/30" : "border-border"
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

            {/* B. Number of Users */}
            <div>
              <label
                htmlFor="workload-users"
                className="block text-sm font-semibold text-foreground"
              >
                Number of Users{" "}
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              </label>
              <p
                id="workload-users-help"
                className="mt-0.5 text-xs text-foreground-muted"
              >
                Positive whole integer from 1 to 1,000,000.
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
                className={`mt-2 min-h-12 w-full rounded-lg border bg-surface px-3.5 py-2.5 font-mono text-base text-foreground placeholder:text-foreground-muted/60 ${
                  usersError ? "border-error bg-error-soft/30" : "border-border"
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

          {/* C. 24-Hour Traffic Curve */}
          <TrafficCurveInput
            values={draft.hourlyTraffic}
            hourlyErrors={validation.hourlyErrors}
            sectionError={trafficError}
            submitAttempted={submitAttempted}
            touchedHours={touchedHours}
            onHourChange={handleHourChange}
            onHourBlur={handleHourBlur}
            onClearAllHours={handleClearAllHours}
          />

          {/* Row 2: Storage & Monthly Data Transfer */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* E. Storage Requirement */}
            <div>
              <label
                htmlFor="workload-storage"
                className="block text-sm font-semibold text-foreground"
              >
                Storage Requirement (GB){" "}
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              </label>
              <p
                id="workload-storage-help"
                className="mt-0.5 text-xs text-foreground-muted"
              >
                Total persistent storage needed in GB (0 or greater).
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
                className={`mt-2 min-h-12 w-full rounded-lg border bg-surface px-3.5 py-2.5 font-mono text-base text-foreground placeholder:text-foreground-muted/60 ${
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

            {/* F. Monthly Outbound Data Transfer */}
            <div>
              <label
                htmlFor="workload-transfer"
                className="block text-sm font-semibold text-foreground"
              >
                Monthly Outbound Data Transfer (GB/month){" "}
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              </label>
              <p
                id="workload-transfer-help"
                className="mt-0.5 text-xs text-foreground-muted"
              >
                Estimated outbound egress per month in GB (0 or greater).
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
                className={`mt-2 min-h-12 w-full rounded-lg border bg-surface px-3.5 py-2.5 font-mono text-base text-foreground placeholder:text-foreground-muted/60 ${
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

          {/* Row 3: Governance & Control Radio Groups */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* G. OS-Level Control */}
            <fieldset
              role="radiogroup"
              aria-required="true"
              aria-invalid={osError ? "true" : "false"}
              aria-describedby={osError ? "os-control-error" : undefined}
              className={`rounded-xl border p-4 ${
                osError
                  ? "border-error bg-error-soft/30"
                  : "border-border-subtle bg-surface-muted/30"
              }`}
            >
              <legend className="px-1 text-sm font-semibold text-foreground">
                Do you need operating-system-level control?{" "}
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              </legend>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {(
                  [
                    { value: "yes", label: "Yes", id: "os-control-yes" },
                    { value: "no", label: "No", id: "os-control-no" },
                  ] as const
                ).map((option) => (
                  <label
                    key={option.value}
                    htmlFor={option.id}
                    className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      draft.needsOSControl === option.value
                        ? "border-accent bg-accent-soft/50 text-foreground"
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

            {/* H. Campus Data Residency */}
            <fieldset
              role="radiogroup"
              aria-required="true"
              aria-invalid={campusError ? "true" : "false"}
              aria-describedby={
                campusError ? "campus-residency-error" : undefined
              }
              className={`rounded-xl border p-4 ${
                campusError
                  ? "border-error bg-error-soft/30"
                  : "border-border-subtle bg-surface-muted/30"
              }`}
            >
              <legend className="px-1 text-sm font-semibold text-foreground">
                Must your data remain on the college campus?{" "}
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              </legend>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {(
                  [
                    { value: "yes", label: "Yes", id: "campus-residency-yes" },
                    { value: "no", label: "No", id: "campus-residency-no" },
                  ] as const
                ).map((option) => (
                  <label
                    key={option.value}
                    htmlFor={option.id}
                    className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      draft.mustStayOnCampus === option.value
                        ? "border-accent bg-accent-soft/50 text-foreground"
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

          {/* Form Actions */}
          <div className="flex flex-col gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-foreground-muted">
              Computes 720-hour costs, recommendations, and elasticity metrics
              via <code className="font-mono">POST /api/estimate</code>.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
              >
                <RotateCcwIcon className="size-4" />
                <span>Reset</span>
              </button>
              <button
                type="submit"
                disabled={isEstimating}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                <CalculatorIcon className="size-4" />
                <span>
                  {isEstimating
                    ? "Calculating Estimate..."
                    : "Calculate Cost & Recommend"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Validated Estimate Results */}
      <div ref={reviewRef} className="space-y-6">
        {apiError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-error/50 bg-error-soft p-4 text-sm font-medium text-error"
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
        ) : (
          <section
            aria-label="Validation preview status"
            className="card-surface flex items-start gap-3 rounded-2xl border border-dashed border-border bg-surface p-5 text-xs leading-5 text-foreground-muted"
          >
            <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-accent" />
            <p>
              <strong className="font-semibold text-foreground">
                Ready for workload analysis.
              </strong>{" "}
              Fill out the workload fields above (or choose a synthetic template)
              and click <strong>Calculate Cost & Recommend</strong> to compare
              all five models and view recommendations.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
