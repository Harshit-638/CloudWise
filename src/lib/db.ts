import { neon } from "@neondatabase/serverless";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Database is not configured. Set DATABASE_URL (or POSTGRES_URL) in .env.local or deployment environment variables."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function getDatabaseUrl(): string | null {
  const url =
    process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
  return url && url.length > 0 ? url : null;
}

export function isDatabaseConfigured(): boolean {
  return getDatabaseUrl() !== null;
}

export function getSql() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new DatabaseNotConfiguredError();
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "Invalid DATABASE_URL format. Expected a valid postgresql:// connection string."
    );
  }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error(
      "Invalid DATABASE_URL protocol. Expected postgres:// or postgresql://."
    );
  }
  return neon(url);
}

let tableInitialized = false;

export async function ensureScenariosTable(): Promise<void> {
  if (tableInitialized) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id UUID PRIMARY KEY,
      workload_name TEXT NOT NULL,
      users INTEGER NOT NULL,
      recommended_service_model TEXT NOT NULL,
      recommended_deployment_model TEXT NOT NULL,
      estimated_monthly_total_inr DOUBLE PRECISION NOT NULL,
      workload_json JSONB NOT NULL,
      estimate_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  tableInitialized = true;
}
