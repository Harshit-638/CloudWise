import { execSync } from "node:child_process";

const COMMIT_ENV_KEYS = [
  "VERCEL_GIT_COMMIT_SHA",
  "NEXT_PUBLIC_COMMIT_SHA",
  "GIT_COMMIT_SHA",
  "GITHUB_SHA",
] as const;

const HEX_SHA_PATTERN = /^[0-9a-f]{7,40}$/i;

function normalizeShortHash(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!HEX_SHA_PATTERN.test(trimmed)) return null;
  return trimmed.slice(0, 7).toLowerCase();
}

/**
 * Returns the actual 7-character Git commit hash from deployment environment
 * variables when present, or falls back to local `git rev-parse`.
 * Returns `null` when unavailable — never invents a commit hash.
 */
export function getShortCommitHash(): string | null {
  for (const key of COMMIT_ENV_KEYS) {
    const hash = normalizeShortHash(process.env[key]);
    if (hash) return hash;
  }

  try {
    const output = execSync("git rev-parse --short=7 HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
      timeout: 2000,
    });
    return normalizeShortHash(output);
  } catch {
    return null;
  }
}
