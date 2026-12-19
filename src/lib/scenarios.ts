import { randomUUID } from "node:crypto";
import type { FullEstimateResponse } from "../types/estimate";
import type { WorkloadInput } from "../types/workload";
import { ensureScenariosTable, getSql, withDbRetry } from "./db";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SavedScenarioSummary {
  id: string;
  workloadName: string;
  users: number;
  recommendedServiceModel: string;
  recommendedDeploymentModel: string;
  estimatedMonthlyTotalInr: number;
  createdAt: string;
}

export interface SavedScenarioRecord extends SavedScenarioSummary {
  workload: WorkloadInput;
  estimate: FullEstimateResponse;
}

export function isValidScenarioId(id: string): boolean {
  return UUID_PATTERN.test(id.trim());
}

function parseJsonColumn<T>(value: unknown): T {
  if (typeof value === "string") {
    return JSON.parse(value) as T;
  }
  return value as T;
}

export async function saveScenario(
  workload: WorkloadInput,
  estimate: FullEstimateResponse
): Promise<SavedScenarioRecord> {
  await ensureScenariosTable();
  const id = randomUUID();
  const rows = await withDbRetry(() => {
    const sql = getSql();
    return sql`
      INSERT INTO scenarios (
        id,
        workload_name,
        users,
        recommended_service_model,
        recommended_deployment_model,
        estimated_monthly_total_inr,
        workload_json,
        estimate_json
      )
      VALUES (
        ${id}::uuid,
        ${workload.workloadName},
        ${workload.users},
        ${estimate.recommendation.recommendedServiceModel},
        ${estimate.recommendation.recommendedDeploymentModel},
        ${estimate.recommendation.estimatedMonthlyTotalInr},
        ${JSON.stringify(workload)}::jsonb,
        ${JSON.stringify(estimate)}::jsonb
      )
      RETURNING
        id::text,
        workload_name,
        users,
        recommended_service_model,
        recommended_deployment_model,
        estimated_monthly_total_inr,
        workload_json,
        estimate_json,
        created_at
    `;
  });

  const row = rows[0];
  return {
    id: String(row.id),
    workloadName: String(row.workload_name),
    users: Number(row.users),
    recommendedServiceModel: String(row.recommended_service_model),
    recommendedDeploymentModel: String(row.recommended_deployment_model),
    estimatedMonthlyTotalInr: Number(row.estimated_monthly_total_inr),
    workload: parseJsonColumn<WorkloadInput>(row.workload_json),
    estimate: parseJsonColumn<FullEstimateResponse>(row.estimate_json),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function listScenarios(
  limit = 50
): Promise<SavedScenarioRecord[]> {
  await ensureScenariosTable();
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));

  const rows = await withDbRetry(() => {
    const sql = getSql();
    return sql`
      SELECT
        id::text,
        workload_name,
        users,
        recommended_service_model,
        recommended_deployment_model,
        estimated_monthly_total_inr,
        workload_json,
        estimate_json,
        created_at
      FROM scenarios
      ORDER BY created_at DESC
      LIMIT ${safeLimit}
    `;
  });

  return rows.map((row) => ({
    id: String(row.id),
    workloadName: String(row.workload_name),
    users: Number(row.users),
    recommendedServiceModel: String(row.recommended_service_model),
    recommendedDeploymentModel: String(row.recommended_deployment_model),
    estimatedMonthlyTotalInr: Number(row.estimated_monthly_total_inr),
    workload: parseJsonColumn<WorkloadInput>(row.workload_json),
    estimate: parseJsonColumn<FullEstimateResponse>(row.estimate_json),
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  const trimmedId = id.trim();
  if (!isValidScenarioId(trimmedId)) {
    return null;
  }
  await ensureScenariosTable();

  const rows = await withDbRetry(() => {
    const sql = getSql();
    return sql`
      SELECT
        id::text,
        workload_name,
        users,
        recommended_service_model,
        recommended_deployment_model,
        estimated_monthly_total_inr,
        workload_json,
        estimate_json,
        created_at
      FROM scenarios
      WHERE id = ${trimmedId}::uuid
      LIMIT 1
    `;
  });

  if (rows.length === 0) return null;
  const row = rows[0];

  return {
    id: String(row.id),
    workloadName: String(row.workload_name),
    users: Number(row.users),
    recommendedServiceModel: String(row.recommended_service_model),
    recommendedDeploymentModel: String(row.recommended_deployment_model),
    estimatedMonthlyTotalInr: Number(row.estimated_monthly_total_inr),
    workload: parseJsonColumn<WorkloadInput>(row.workload_json),
    estimate: parseJsonColumn<FullEstimateResponse>(row.estimate_json),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const trimmedId = id.trim();
  if (!isValidScenarioId(trimmedId)) {
    return false;
  }
  await ensureScenariosTable();

  const rows = await withDbRetry(() => {
    const sql = getSql();
    return sql`
      DELETE FROM scenarios
      WHERE id = ${trimmedId}::uuid
      RETURNING id::text
    `;
  });
  return rows.length > 0;
}
