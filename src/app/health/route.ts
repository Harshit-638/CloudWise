import { connection, NextResponse } from "next/server";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";
import { getShortCommitHash } from "@/lib/git";

/**
 * GET /health
 *
 * Dynamically evaluated per request (`await connection()` opts out of Next.js 16
 * Cache Components prerendering).
 *
 * Commit hash resolution order (see `src/lib/git.ts`):
 * 1. Deployment environment variables (`VERCEL_GIT_COMMIT_SHA`,
 *    `NEXT_PUBLIC_COMMIT_SHA`, `GIT_COMMIT_SHA`, `GITHUB_SHA`).
 * 2. Development fallback: runs `git rev-parse --short=7 HEAD` locally when
 *    no deployment env var is set.
 * 3. Returns `null` if neither source is available — never fabricates a hash.
 */
export async function GET() {
  await connection();
  const commit = getShortCommitHash();

  return NextResponse.json(
    {
      roll_no: CLOUDWISE_CONFIG.rollNo,
      problem: CLOUDWISE_CONFIG.problem,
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
