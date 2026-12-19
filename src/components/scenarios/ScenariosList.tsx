"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  DatabaseIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/Icons";
import { CopyLinkButton } from "@/components/scenarios/CopyLinkButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { SavedScenarioRecord } from "@/lib/scenarios";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatSavedDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })}`;
}

function summarizeTraffic(hourlyTraffic: number[]): {
  peak: number;
  avg: string;
} {
  if (hourlyTraffic.length === 0) return { peak: 0, avg: "0" };
  const peak = Math.max(...hourlyTraffic);
  const avg =
    hourlyTraffic.reduce((sum, val) => sum + val, 0) / hourlyTraffic.length;
  return { peak, avg: avg.toFixed(1) };
}

export function ScenariosList({
  initialScenarios,
  databaseConfigured,
  loadError,
}: {
  initialScenarios: SavedScenarioRecord[];
  databaseConfigured: boolean;
  loadError?: string;
}) {
  const [scenarios, setScenarios] =
    useState<SavedScenarioRecord[]>(initialScenarios);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [modelFilter, setModelFilter] = useState<string>("all");
  const [confirmTarget, setConfirmTarget] =
    useState<SavedScenarioRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const uniqueServiceModels = useMemo(() => {
    const models = new Set<string>();
    for (const s of scenarios) {
      models.add(s.recommendedServiceModel);
    }
    return Array.from(models).sort();
  }, [scenarios]);

  const filteredScenarios = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return scenarios.filter((item) => {
      if (modelFilter !== "all" && item.recommendedServiceModel !== modelFilter) {
        return false;
      }
      if (!query) return true;
      return (
        item.workloadName.toLowerCase().includes(query) ||
        item.recommendedServiceModel.toLowerCase().includes(query) ||
        item.recommendedDeploymentModel.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query)
      );
    });
  }, [scenarios, searchQuery, modelFilter]);

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    const id = confirmTarget.id;
    setDeletingId(id);
    setActionError(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setActionError(body.error ?? "Unable to delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      setConfirmTarget(null);
    } catch {
      setActionError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!databaseConfigured) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-amber/35 bg-amber-soft p-5 text-xs leading-5 text-foreground"
        >
          <AlertCircleIcon className="mt-0.5 size-5 shrink-0 text-amber" />
          <div>
            <p className="font-semibold text-foreground">
              Neon PostgreSQL is not connected (DATABASE_URL missing)
            </p>
            <p className="mt-1 text-foreground-secondary">
              CloudWise never fakes database persistence. Add your Neon
              connection string as{" "}
              <code className="font-mono">DATABASE_URL</code> in{" "}
              <code className="font-mono">.env.local</code> or Vercel
              Environment Variables to save, compare, and share scenarios.
            </p>
          </div>
        </div>

        <EmptyState
          icon={<DatabaseIcon className="size-6" />}
          title="Database persistence awaiting configuration"
          description="You can still run full 720-hour cost estimates, recommendations, and 24-hour elasticity simulations in Cost Advisor and Elasticity Simulator."
          actionLabel="Open cost advisor"
          actionHref="/advisor"
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-error/35 bg-error-soft p-5 text-sm text-error"
      >
        <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-semibold">Unable to load saved scenarios</p>
          <p className="mt-1 text-xs">{loadError}</p>
        </div>
      </div>
    );
  }

  if (scenarios.length === 0) {
    return (
      <EmptyState
        icon={<DatabaseIcon className="size-6" />}
        title="No saved scenarios yet"
        description="Run a workload calculation in Cost Advisor and click Save & share scenario to persist it to Neon PostgreSQL."
        actionLabel="Create cost estimate"
        actionHref="/advisor"
      />
    );
  }

  const compared = selectedIds
    .map((id) => scenarios.find((s) => s.id === id))
    .filter((s): s is SavedScenarioRecord => Boolean(s));

  const monthlyDelta =
    compared.length === 2
      ? compared[1].estimatedMonthlyTotalInr -
        compared[0].estimatedMonthlyTotalInr
      : 0;

  const comparedTraffic = compared.map((item) =>
    summarizeTraffic(item.workload.hourlyTraffic)
  );

  return (
    <div className="space-y-6">
      {actionError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-error/35 bg-error-soft px-4 py-3 text-xs font-medium text-error"
        >
          <AlertCircleIcon className="size-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {/* Side-by-Side Scenario Comparison (when 2 selected) */}
      {compared.length === 2 ? (
        <section
          aria-labelledby="compare-heading"
          className="card-surface overflow-hidden rounded-xl border border-accent/40 bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-accent-soft/45 px-5 py-3.5 sm:px-6">
            <div>
              <h2
                id="compare-heading"
                className="text-sm font-semibold text-foreground"
              >
                Side-by-side scenario comparison
              </h2>
              <p className="text-xs text-foreground-secondary">
                {compared[0].workloadName} vs {compared[1].workloadName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
            >
              Clear selection
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                  <th className="px-6 py-2.5 font-medium">Metric</th>
                  <th className="px-4 py-2.5 font-semibold text-foreground">
                    {compared[0].workloadName}
                  </th>
                  <th className="px-6 py-2.5 font-semibold text-foreground">
                    {compared[1].workloadName}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Recommended service
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-foreground">
                    {compared[0].recommendedServiceModel}
                  </td>
                  <td className="px-6 py-2.5 font-semibold text-foreground">
                    {compared[1].recommendedServiceModel}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Deployment model
                  </td>
                  <td className="px-4 py-2.5 text-foreground">
                    {compared[0].recommendedDeploymentModel}
                  </td>
                  <td className="px-6 py-2.5 text-foreground">
                    {compared[1].recommendedDeploymentModel}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Monthly total (720h)
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold tabular-nums text-accent">
                    {formatInr(compared[0].estimatedMonthlyTotalInr)}
                  </td>
                  <td className="px-6 py-2.5 font-mono font-semibold tabular-nums text-accent">
                    {formatInr(compared[1].estimatedMonthlyTotalInr)}{" "}
                    <span className="font-normal text-foreground-muted">
                      ({monthlyDelta >= 0 ? "+" : ""}
                      {formatInr(monthlyDelta)})
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Mixed Reserved + Burst total
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-foreground">
                    {formatInr(
                      compared[0].estimate.costEstimate.mixedPlan
                        .totalMonthlyInr
                    )}
                  </td>
                  <td className="px-6 py-2.5 font-mono tabular-nums text-foreground">
                    {formatInr(
                      compared[1].estimate.costEstimate.mixedPlan
                        .totalMonthlyInr
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Users / Storage / Egress
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-foreground">
                    {compared[0].users.toLocaleString("en-IN")} /{" "}
                    {compared[0].workload.storageGB} GB /{" "}
                    {compared[0].workload.monthlyDataTransferGB} GB
                  </td>
                  <td className="px-6 py-2.5 font-mono tabular-nums text-foreground">
                    {compared[1].users.toLocaleString("en-IN")} /{" "}
                    {compared[1].workload.storageGB} GB /{" "}
                    {compared[1].workload.monthlyDataTransferGB} GB
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Peak / Avg RPS
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-foreground">
                    {comparedTraffic[0].peak} / {comparedTraffic[0].avg}
                  </td>
                  <td className="px-6 py-2.5 font-mono tabular-nums text-foreground">
                    {comparedTraffic[1].peak} / {comparedTraffic[1].avg}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-2.5 font-medium text-foreground-muted">
                    Elasticity savings & lag hours
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-success">
                    {formatInr(
                      compared[0].estimate.elasticity.scalingSavingsMonthlyInr
                    )}{" "}
                    ({compared[0].estimate.elasticity.scalingSavingsPercent}%) ·{" "}
                    {
                      compared[0].estimate.elasticity.underProvisionedHours
                        .length
                    }
                    h lag
                  </td>
                  <td className="px-6 py-2.5 font-mono tabular-nums text-success">
                    {formatInr(
                      compared[1].estimate.elasticity.scalingSavingsMonthlyInr
                    )}{" "}
                    ({compared[1].estimate.elasticity.scalingSavingsPercent}%) ·{" "}
                    {
                      compared[1].estimate.elasticity.underProvisionedHours
                        .length
                    }
                    h lag
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Filter & Search Toolbar */}
      <section
        aria-label="Filter saved scenarios"
        className="card-surface rounded-xl border border-border-subtle bg-surface p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 lg:max-w-sm">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-foreground-muted" />
              <label htmlFor="scenario-search" className="sr-only">
                Search saved scenarios
              </label>
              <input
                id="scenario-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workload name or model..."
                className="min-h-11 w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-foreground-muted focus:border-accent"
              />
            </div>

            <div className="sm:w-52">
              <label htmlFor="scenario-model-filter" className="sr-only">
                Filter by recommended service model
              </label>
              <select
                id="scenario-model-filter"
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent"
              >
                <option value="all">All service models</option>
                {uniqueServiceModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-secondary">
            <span>
              Showing{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {filteredScenarios.length}
              </strong>{" "}
              of{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {scenarios.length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-border">
              |
            </span>
            <span>
              Compare:{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {selectedIds.length}/2
              </strong>{" "}
              selected
            </span>
          </div>
        </div>
      </section>

      {filteredScenarios.length === 0 ? (
        <div className="card-surface rounded-xl border border-border-subtle bg-surface p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            No scenarios match your current filter
          </p>
          <p className="mt-1 text-xs text-foreground-muted">
            Clear the search term or model filter to view all{" "}
            {scenarios.length} saved scenarios.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setModelFilter("all");
            }}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Sales CRM Table */}
          <section
            aria-label="Saved scenarios table"
            className="card-surface hidden overflow-hidden rounded-xl border border-border-subtle bg-surface lg:block"
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-muted text-foreground-muted">
                    <th className="py-2.5 pl-5 pr-2 font-medium">Compare</th>
                    <th className="px-3 py-2.5 font-medium">Workload</th>
                    <th className="px-3 py-2.5 font-medium">Recommendation</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Users
                    </th>
                    <th className="px-3 py-2.5 font-medium">
                      Storage / Egress
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Monthly total
                    </th>
                    <th className="py-2.5 pl-3 pr-5 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredScenarios.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    return (
                      <tr
                        key={item.id}
                        className={
                          isSelected
                            ? "bg-accent-soft/35"
                            : "hover:bg-surface-muted/60"
                        }
                      >
                        <td className="py-3 pl-5 pr-2">
                          <button
                            type="button"
                            onClick={() => toggleCompare(item.id)}
                            aria-pressed={isSelected}
                            className={`inline-flex min-h-9 items-center rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? "border-accent bg-accent text-accent-foreground"
                                : "border-border bg-surface text-foreground-secondary hover:bg-surface-muted hover:text-foreground"
                            }`}
                          >
                            {isSelected ? "Selected" : "Compare"}
                          </button>
                        </td>

                        <td className="max-w-xs px-3 py-3">
                          <Link
                            href={`/scenario/${item.id}`}
                            className="block truncate font-semibold text-foreground hover:text-accent"
                          >
                            {item.workloadName}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-foreground-muted">
                            Saved {formatSavedDate(item.createdAt)}
                          </p>
                        </td>

                        <td className="px-3 py-3">
                          <p className="font-medium text-foreground">
                            {item.recommendedServiceModel}
                          </p>
                          <p className="mt-0.5 text-[11px] text-foreground-muted">
                            {item.recommendedDeploymentModel}
                          </p>
                        </td>

                        <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                          {item.users.toLocaleString("en-IN")}
                        </td>

                        <td className="px-3 py-3 font-mono tabular-nums text-foreground-secondary">
                          {item.workload.storageGB} GB /{" "}
                          {item.workload.monthlyDataTransferGB} GB
                        </td>

                        <td className="px-3 py-3 text-right font-mono text-sm font-semibold tabular-nums text-foreground">
                          {formatInr(item.estimatedMonthlyTotalInr)}
                        </td>

                        <td className="py-3 pl-3 pr-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <CopyLinkButton
                              href={`/scenario/${item.id}`}
                              compact
                            />
                            <Link
                              href={`/scenario/${item.id}`}
                              className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-accent hover:bg-accent-soft"
                            >
                              <span>Open</span>
                              <ArrowRightIcon className="size-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirmTarget(item)}
                              aria-label={`Delete ${item.workloadName}`}
                              className="inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-surface px-2 py-1.5 text-error transition-colors hover:bg-error-soft"
                            >
                              <TrashIcon className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Tablet & Mobile Stacked Cards */}
          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {filteredScenarios.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className={`card-surface rounded-xl border bg-surface p-4 ${
                    isSelected ? "border-accent" : "border-border-subtle"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-foreground">
                        {item.workloadName}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <StatusBadge tone="accent">
                          {item.recommendedServiceModel}
                        </StatusBadge>
                        <StatusBadge tone="neutral">
                          {item.recommendedDeploymentModel}
                        </StatusBadge>
                      </div>
                    </div>
                    <p className="shrink-0 font-mono text-base font-semibold tabular-nums text-foreground">
                      {formatInr(item.estimatedMonthlyTotalInr)}
                      <span className="block text-right text-[11px] font-normal text-foreground-muted">
                        /month
                      </span>
                    </p>
                  </div>

                  <p className="mt-2.5 text-xs text-foreground-secondary">
                    <span className="font-mono tabular-nums">
                      {item.users.toLocaleString("en-IN")}
                    </span>{" "}
                    users ·{" "}
                    <span className="font-mono tabular-nums">
                      {item.workload.storageGB} GB
                    </span>{" "}
                    storage ·{" "}
                    <span className="font-mono tabular-nums">
                      {item.workload.monthlyDataTransferGB} GB
                    </span>{" "}
                    egress
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                    <button
                      type="button"
                      onClick={() => toggleCompare(item.id)}
                      aria-pressed={isSelected}
                      className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border bg-surface text-foreground"
                      }`}
                    >
                      {isSelected ? "Selected" : "Compare"}
                    </button>

                    <CopyLinkButton href={`/scenario/${item.id}`} />

                    <button
                      type="button"
                      onClick={() => setConfirmTarget(item)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-error hover:bg-error-soft"
                    >
                      <TrashIcon className="size-3.5" />
                      <span>Delete</span>
                    </button>

                    <Link
                      href={`/scenario/${item.id}`}
                      className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-accent-foreground"
                    >
                      <span>Open</span>
                      <ArrowRightIcon className="size-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        title="Delete saved scenario?"
        description={
          confirmTarget
            ? `This permanently deletes "${confirmTarget.workloadName}" from Neon PostgreSQL. Any shareable /scenario/${confirmTarget.id} link will stop resolving.`
            : ""
        }
        confirmLabel="Delete scenario"
        cancelLabel="Keep scenario"
        busy={deletingId !== null}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deletingId) setConfirmTarget(null);
        }}
      />
    </div>
  );
}
