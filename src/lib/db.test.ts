import assert from "node:assert/strict";
import test from "node:test";
import { isValidScenarioId } from "./scenarios";
import {
  DatabaseNotConfiguredError,
  getDatabaseUrl,
  getSql,
  isDatabaseConfigured,
  isTransientDbError,
  sanitizeDbErrorForLog,
  withDbRetry,
} from "./db";

test("Database helpers detect missing DATABASE_URL and throw DatabaseNotConfiguredError", () => {
  const prevDb = process.env.DATABASE_URL;
  const prevPg = process.env.POSTGRES_URL;
  try {
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_URL;

    assert.equal(getDatabaseUrl(), null);
    assert.equal(isDatabaseConfigured(), false);
    assert.throws(() => getSql(), DatabaseNotConfiguredError);
  } finally {
    if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    if (prevPg !== undefined) process.env.POSTGRES_URL = prevPg;
  }
});

test("Database helper rejects invalid connection strings cleanly", () => {
  const prevDb = process.env.DATABASE_URL;
  try {
    process.env.DATABASE_URL = "not-a-valid-postgres-url";
    assert.equal(isDatabaseConfigured(), true);
    assert.throws(() => getSql());
  } finally {
    if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    else delete process.env.DATABASE_URL;
  }
});

test("Transient DB retry retries connect timeouts cleanly and avoids retrying non-transient errors", async () => {
  const timeoutErr = Object.assign(new Error("fetch failed"), {
    sourceError: {
      cause: { code: "UND_ERR_CONNECT_TIMEOUT" },
    },
  });
  assert.equal(isTransientDbError(timeoutErr), true);

  let attempts = 0;
  const result = await withDbRetry(async () => {
    attempts += 1;
    if (attempts < 2) throw timeoutErr;
    return "ok";
  });
  assert.equal(result, "ok");
  assert.equal(attempts, 2);

  let fatalAttempts = 0;
  await assert.rejects(() =>
    withDbRetry(async () => {
      fatalAttempts += 1;
      throw new Error("syntax error at or near SELECT");
    })
  );
  assert.equal(fatalAttempts, 1);
});

test("Database log sanitizer redacts Postgres credentials even when password contains @", () => {
  const raw =
    "Error connecting to postgresql://user_abc:super_secret@ep-test.neon.tech/neondb";
  const cleaned = sanitizeDbErrorForLog(new Error(raw));
  assert.equal(cleaned.includes("super_secret"), false);
  assert.equal(cleaned.includes("postgresql://[redacted]@ep-test.neon.tech"), true);

  const atPasswordRaw =
    "Error connecting to postgresql://user_abc:p@ssw0rd@ep-test.neon.tech/neondb";
  const atCleaned = sanitizeDbErrorForLog(new Error(atPasswordRaw));
  assert.equal(atCleaned.includes("p@ssw0rd"), false);
  assert.equal(atCleaned.includes("postgresql://[redacted]@ep-test.neon.tech"), true);
});

test("Scenario ID UUID validator trims and enforces UUID format", () => {
  assert.equal(
    isValidScenarioId(" 72bd62a3-4898-453b-ac94-7ae8452db9ae "),
    true
  );
  assert.equal(isValidScenarioId("sample-internal-portal"), false);
  assert.equal(isValidScenarioId("not-a-uuid"), false);
});
