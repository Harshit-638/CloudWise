"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  DatabaseIcon,
} from "@/components/Icons";
import type { SavedScenarioRecord } from "@/lib/scenarios";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleDelete = async (id: string) => {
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
          className="flex items-start gap-3 rounded-2xl border border-amber/40 bg-amber-soft p-5 text-xs leading-5 text-foreground"
        >
          <AlertCircleIcon className="mt-0.5 size-5 shrink-0 text-amber" />
          <div>
            <p className="font-bold text-foreground">
              Neon PostgreSQL is not connected yet (`DATABASE_URL` missing)
            </p>
            <p className="mt-1 text-foreground-muted">
              CloudWise never fakes database persistence. Add your free Neon
              connection string as <code className="font-mono">DATABASE_URL</code>{" "}
              in <code className="font-mono">.env.local</code> (or Vercel
              Environment Variables) to save, compare, and share scenarios.
            </p>
          </div>
        </div>

        <EmptyState
          icon={<DatabaseIcon className="size-6" />}
          title="Database persistence awaiting configuration"
          description="You can still run full 720-hour cost estimates, recommendations, and 24-hour elasticity simulations right now in Cost Advisor and Elasticity Simulator."
          actionLabel="Open Cost Advisor"
          actionHref="/advisor"
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-error/40 bg-error-soft p-5 text-sm text-error"
      >
        <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-bold">Unable to load saved scenarios</p>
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
        description="Run a workload calculation in Cost Advisor and click Save & Share Scenario to persist it to Neon PostgreSQL."
        actionLabel="Create Cost Estimate"
        actionHref="/advisor"
      />
    );
  }

  const compared = selectedIds
    .map((id) => scenarios.find((s) => s.id === id))
    .filter((s): s is SavedScenarioRecord => Boolean(s));

  return (
    <div className="space-y-6">
      {actionError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-error/40 bg-error-soft p-3 text-xs font-medium text-error"
        >
          <AlertCircleIcon className="size-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {/* Side-by-Side Scenario Comparison (when 2 selected) */}
      {compared.length === 2 ? (
        <section
          aria-labelledby="compare-heading"
          className="card-surface rounded-2xl border-2 border-accent/40 bg-surface p-5 sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2
              id="compare-heading"
              className="text-base font-bold text-foreground"
            >
              Side-by-Side Scenario Comparison
            </h2>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-semibold text-accent underline underline-offset-2"
            >
              Clear selection
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border text-foreground-muted">
                  <th className="py-2 pr-4 font-semibold">Metric</th>
                  <th className="px-3 py-2 font-bold text-foreground">
                    {compared[0].workloadName}
                  </th>
                  <th className="py-2 pl-3 font-bold text-foreground">
                    {compared[1].workloadName}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground-muted">
                    Recommended Service
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-foreground">
                    {compared[0].recommendedServiceModel}
                  </td>
                  <td className="py-2.5 pl-3 font-semibold text-foreground">
                    {compared[1].recommendedServiceModel}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground-muted">
                    Deployment Model
                  </td>
                  <td className="px-3 py-2.5 text-foreground">
                    {compared[0].recommendedDeploymentModel}
                  </td>
                  <td className="py-2.5 pl-3 text-foreground">
                    {compared[1].recommendedDeploymentModel}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground-muted">
                    Monthly Total
                  </td>
                  <td className="px-3 py-2.5 font-mono font-bold text-accent">
                    {formatInr(compared[0].estimatedMonthlyTotalInr)}
                  </td>
                  <td className="py-2.5 pl-3 font-mono font-bold text-accent">
                    {formatInr(compared[1].estimatedMonthlyTotalInr)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground-muted">
                    Users / Storage / Egress
                  </td>
                  <td className="px-3 py-2.5 font-mono text-foreground">
                    {compared[0].users.toLocaleString("en-IN")} /{" "}
                    {compared[0].workload.storageGB}GB /{" "}
                    {compared[0].workload.monthlyDataTransferGB}GB
                  </td>
                  <td className="py-2.5 pl-3 font-mono text-foreground">
                    {compared[1].users.toLocaleString("en-IN")} /{" "}
                    {compared[1].workload.storageGB}GB /{" "}
                    {compared[1].workload.monthlyDataTransferGB}GB
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground-muted">
                    Scaling Savings (Elasticity)
                  </td>
                  <td className="px-3 py-2.5 font-mono text-success">
                    {formatInr(
                      compared[0].estimate.elasticity.scalingSavingsMonthlyInr
                    )}{" "}
                    ({compared[0].estimate.elasticity.scalingSavingsPercent}%)
                  </td>
                  <td className="py-2.5 pl-3 font-mono text-success">
                    {formatInr(
                      compared[1].estimate.elasticity.scalingSavingsMonthlyInr
                    )}{" "}
                    ({compared[1].estimate.elasticity.scalingSavingsPercent}%)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <div className="flex items-center justify-between text-xs text-foreground-muted">
        <span>
          Select any 2 scenarios to compare side by side ({selectedIds.length}/2
          selected).
        </span>
        <Link
          href="/advisor"
          className="font-semibold text-accent underline underline-offset-2"
        >
          + New Cost Estimate
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {scenarios.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <article
              key={item.id}
              className={`card-surface flex flex-col rounded-2xl border bg-surface p-5 ${
                isSelected ? "border-accent" : "border-border-subtle"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-foreground">
                    {item.workloadName}
                  </h2>
                  <p className="mt-0.5 text-xs text-foreground-muted">
                    {item.recommendedServiceModel} ·{" "}
                    {item.recommendedDeploymentModel}
                  </p>
                </div>
                <p className="shrink-0 font-mono text-lg font-bold text-accent">
                  {formatInr(item.estimatedMonthlyTotalInr)}
                  <span className="text-xs font-normal text-foreground-muted">
                    /mo
                  </span>
                </p>
              </div>

              <p className="mt-3 text-xs text-foreground-muted">
                {item.users.toLocaleString("en-IN")} users ·{" "}
                {item.workload.storageGB} GB storage ·{" "}
                {item.workload.monthlyDataTransferGB} GB egress
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    aria-pressed={isSelected}
                    className={`rounded-md border px-2.5 py-1.5 font-medium transition-colors ${
                      isSelected
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {isSelected ? "Selected" : "Compare"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    className="rounded-md border border-border bg-surface px-2.5 py-1.5 font-medium text-error hover:bg-error-soft disabled:opacity-50"
                  >
                    {deletingId === item.id ? "Deleting..." : "Delete"}
                  </button>
                </div>

                <Link
                  href={`/scenario/${item.id}`}
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:text-accent-hover"
                >
                  <span>Open Report</span>
                  <ArrowRightIcon className="size-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
