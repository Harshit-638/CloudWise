import { connection, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
  isTransientDbError,
  sanitizeDbErrorForLog,
} from "@/lib/db";
import {
  deleteScenarioById,
  getScenarioById,
  isValidScenarioId,
} from "@/lib/scenarios";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { id } = await context.params;

  if (!isValidScenarioId(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a valid UUID." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error: "Database is not configured (missing DATABASE_URL).",
      },
      { status: 503 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { scenario },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch scenario:", sanitizeDbErrorForLog(error));
    if (isTransientDbError(error)) {
      return NextResponse.json(
        {
          error:
            "Database connection timed out while retrieving scenario. Please try again.",
        },
        { status: 503, headers: { "Retry-After": "2" } }
      );
    }
    return NextResponse.json(
      { error: "Unable to retrieve scenario from PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { id } = await context.params;

  if (!isValidScenarioId(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a valid UUID." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured (missing DATABASE_URL)." },
      { status: 503 }
    );
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { deleted: true, id },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to delete scenario:", sanitizeDbErrorForLog(error));
    if (isTransientDbError(error)) {
      return NextResponse.json(
        {
          error:
            "Database connection timed out while deleting scenario. Please try again.",
        },
        { status: 503, headers: { "Retry-After": "2" } }
      );
    }
    return NextResponse.json(
      { error: "Unable to delete scenario." },
      { status: 500 }
    );
  }
}
