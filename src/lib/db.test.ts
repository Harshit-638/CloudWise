import assert from "node:assert/strict";
import test from "node:test";
import {
  DatabaseNotConfiguredError,
  getDatabaseUrl,
  getSql,
  isDatabaseConfigured,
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
