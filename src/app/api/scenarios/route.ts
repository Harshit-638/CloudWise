import { connection, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
  isTransientDbError,
  sanitizeDbErrorForLog,
} from "@/lib/db";
import { runFullEstimate } from "@/lib/engine/estimate";
import { listScenarios, saveScenario } from "@/lib/scenarios";
import { validateWorkloadJsonPayload } from "@/lib/validation/workload";

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        scenarios: [],
        message:
          "Database persistence is awaiting DATABASE_URL configuration (Neon PostgreSQL).",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }

  try {
    const scenarios = await listScenarios();
    return NextResponse.json(
      {
        configured: true,
        scenarios,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    console.error("Failed to list scenarios:", sanitizeDbErrorForLog(error));
    if (isTransientDbError(error)) {
      return NextResponse.json(
        {
          error:
            "Database connection timed out while waking up. Please try again shortly.",
        },
        { status: 503, headers: { "Retry-After": "2" } }
      );
    }
    return NextResponse.json(
      { error: "Unable to query scenarios from PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "Cannot save scenario yet: DATABASE_URL is not configured in the environment.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validation = validateWorkloadJsonPayload(body);
  if (!validation.valid || !validation.data) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        fieldErrors: validation.fieldErrors,
        hourlyErrors: validation.hourlyErrors,
        issues: validation.summary,
      },
      { status: 400 }
    );
  }

  try {
    // Recompute deterministically on the server to guarantee integrity
    const estimate = runFullEstimate(validation.data);
    const saved = await saveScenario(validation.data, estimate);

    return NextResponse.json(
      {
        id: saved.id,
        sharePath: `/scenario/${saved.id}`,
        scenario: saved,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to save scenario:", sanitizeDbErrorForLog(error));
    if (isTransientDbError(error)) {
      return NextResponse.json(
        {
          error:
            "Database connection timed out while saving. Please retry in a moment.",
        },
        { status: 503, headers: { "Retry-After": "2" } }
      );
    }
    return NextResponse.json(
      { error: "Unable to save scenario to PostgreSQL." },
      { status: 500 }
    );
  }
}
