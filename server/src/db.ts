import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { INTAKE_SURVEY } from "./seed.js";

// A relative DB_PATH is resolved from the directory the server is started in.
const dbPath =
  process.env.DB_PATH ||
  fileURLToPath(new URL("../data/app.db", import.meta.url));
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

// Same format as Date.prototype.toISOString(), so the two compare correctly.
const ISO_NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (${ISO_NOW})
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (${ISO_NOW})
  );

  CREATE TABLE IF NOT EXISTS surveys (
    id    INTEGER PRIMARY KEY,
    slug  TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS questions (
    id        INTEGER PRIMARY KEY,
    survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    key       TEXT NOT NULL,
    position  INTEGER NOT NULL,
    label     TEXT NOT NULL,
    description TEXT,
    type      TEXT NOT NULL CHECK (type IN (
                'text', 'textarea', 'number', 'date',
                'single_choice', 'multi_choice'
              )),
    required  INTEGER NOT NULL CHECK (required IN (0, 1)),
    options   TEXT CHECK (options IS NULL OR json_valid(options)),
    min       REAL,
    max       REAL,
    whole_number INTEGER NOT NULL DEFAULT 0 CHECK (whole_number IN (0, 1)),
    no_future    INTEGER NOT NULL DEFAULT 0 CHECK (no_future IN (0, 1)),
    UNIQUE (survey_id, key),
    UNIQUE (survey_id, position)
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id         INTEGER PRIMARY KEY,
    survey_id  INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (${ISO_NOW})
  );

  CREATE TABLE IF NOT EXISTS answers (
    submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    -- No cascade: a question that has answers cannot be deleted.
    question_id   INTEGER NOT NULL REFERENCES questions(id),
    value         TEXT NOT NULL CHECK (json_valid(value)),
    PRIMARY KEY (submission_id, question_id)
  );

  -- UNIQUE and PRIMARY KEY constraints above are already indexed.
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS idx_submissions_user ON submissions(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_submissions_survey ON submissions(survey_id);
  CREATE INDEX IF NOT EXISTS idx_answers_question ON answers(question_id);
`);

export function one<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined;
}

export function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
  return db.prepare(sql).all(...params) as T[];
}

/** Runs fn atomically. fn must be synchronous, and calls cannot be nested. */
export function transaction<T>(fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function seedSurvey(): void {
  transaction(() => {
    const { slug, title, questions } = INTAKE_SURVEY;
    if (one("SELECT 1 FROM surveys WHERE slug = ?", slug)) return;

    const { lastInsertRowid: surveyId } = db
      .prepare("INSERT INTO surveys (slug, title) VALUES (?, ?)")
      .run(slug, title);

    const insertQuestion = db.prepare(`
      INSERT INTO questions
        (survey_id, key, position, label, description, type, required,
         options, min, max, whole_number, no_future)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    questions.forEach((q, position) => {
      insertQuestion.run(
        surveyId,
        q.key,
        position,
        q.label,
        q.description ?? null,
        q.type,
        q.required ? 1 : 0,
        q.options ? JSON.stringify(q.options) : null,
        q.min ?? null,
        q.max ?? null,
        q.wholeNumber ? 1 : 0,
        q.noFuture ? 1 : 0,
      );
    });
  });
}

seedSurvey();
