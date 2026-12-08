import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";

// Runs before each test file imports anything, so the real database is never opened.
const dir = mkdtempSync(join(tmpdir(), "care-intake-test-"));
process.env.DB_PATH = join(dir, "test.db");
// High enough not to get in the way. security.test.ts lowers it.
process.env.AUTH_RATE_LIMIT = "1000";

afterAll(async () => {
  // Windows cannot delete a database that is still open.
  const { db } = await import("./db/index.js");
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
