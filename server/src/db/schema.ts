// Same format as Date.prototype.toISOString(), so the two compare correctly.
const ISO_NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

export const SCHEMA = `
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
`;
