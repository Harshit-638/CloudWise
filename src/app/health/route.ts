import { connection, NextResponse } from "next/server";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";
import { getShortCommitHash } from "@/lib/git";

export async function GET() {
  await connection();
  const commit = getShortCommitHash();

  return NextResponse.json(
    {
      roll_no: CLOUDWISE_CONFIG.project.rollNumber,
      problem: CLOUDWISE_CONFIG.project.problemNumber,
      commit,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
