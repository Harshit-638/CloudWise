import { connection, NextResponse } from "next/server";
import { runFullEstimate } from "@/lib/engine/estimate";
import { validateWorkloadJsonPayload } from "@/lib/validation/workload";
import type { ElasticityModelId } from "@/types/estimate";

const VALID_ELASTICITY_MODELS = new Set<ElasticityModelId>([
  "iaas-small",
  "iaas-medium",
  "iaas-large",
  "paas",
]);

export async function POST(request: Request) {
  await connection();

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

  const rawModel =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>).elasticityModelId
      : undefined;

  const elasticityModelId =
    typeof rawModel === "string" &&
    VALID_ELASTICITY_MODELS.has(rawModel as ElasticityModelId)
      ? (rawModel as ElasticityModelId)
      : undefined;

  const estimate = runFullEstimate(validation.data, elasticityModelId);

  return NextResponse.json(estimate, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
