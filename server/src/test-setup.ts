import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";

// Runs before each test file imports anything, so db.ts never opens real data.
const dir = mkdtempSync(join(tmpdir(), "care-intake-test-"));
process.env.DB_PATH = join(dir, "test.db");

afterAll(async () => {
  // Windows cannot delete a database that is still open.
  const { db } = await import("./db.js");
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
