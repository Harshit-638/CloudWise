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

const TRANSIENT_ERROR_CODES = new Set([
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
]);

function extractErrorCodes(error: unknown): string[] {
  const codes: string[] = [];
  const queue: unknown[] = [error];
  const seen = new Set<unknown>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || typeof current !== "object" || seen.has(current)) continue;
    seen.add(current);
    const record = current as Record<string, unknown>;
    if (typeof record.code === "string") {
      codes.push(record.code);
    }
    if (record.cause) queue.push(record.cause);
    if (record.sourceError) queue.push(record.sourceError);
  }
  return codes;
}

export function isTransientDbError(error: unknown): boolean {
  const codes = extractErrorCodes(error);
  if (codes.some((code) => TRANSIENT_ERROR_CODES.has(code))) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("connect timeout") ||
      msg.includes("fetch failed") ||
      msg.includes("econnreset") ||
      msg.includes("etimedout")
    );
  }
  return false;
}

export function sanitizeDbErrorForLog(error: unknown): string {
  const raw =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error);
  return raw.replace(
    /postgres(?:ql)?:\/\/\S+@/gi,
    "postgresql://[redacted]@"
  );
}

export async function withDbRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isTransientDbError(error) || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = attempt === 1 ? 250 : 600;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

let tableInitialized = false;
let tableInitPromise: Promise<void> | null = null;

export async function ensureScenariosTable(): Promise<void> {
  if (tableInitialized) return;
  if (!tableInitPromise) {
    tableInitPromise = withDbRetry(async () => {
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
    })
      .then(() => {
        tableInitialized = true;
      })
      .finally(() => {
        tableInitPromise = null;
      });
  }
  await tableInitPromise;
}
