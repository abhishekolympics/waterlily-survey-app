# Care Intake

A long-term care intake survey. Users sign up, answer one question per screen, review their answers, submit, and can read their past submissions.

- **Server:** Express 5, TypeScript, SQLite (`node:sqlite`), Zod
- **Client:** React 19, React Router, Tailwind CSS, Vite

## How to run

You need **Node 22.13 or newer**.

From the repo root:

```bash
npm run setup   # install root, server and client packages
npm run dev     # API on http://localhost:3001, app on http://localhost:5173
```

Open http://localhost:5173 and create an account. Vite proxies `/api` to the server, so the session cookie works without any CORS setup.

The database is created at `server/data/app.db` on first start, and the survey is seeded if it is missing. To start over, stop the server and delete `server/data/`. Set `DB_PATH` to keep the database somewhere else.

Node 22 prints a warning that SQLite is experimental. It is expected.

### Checks

```bash
npm test                      # validation and API tests (temp database)
npm run build                 # type check and build both
npm run lint --prefix client
```

### Production

```bash
npm run build
npm start       # app and API on http://localhost:3001
```

Express serves the built client from `client/dist`. Put it behind HTTPS, because the session cookie is `Secure`.

| Variable | Purpose |
| --- | --- |
| `PORT` | Server port. Default 3001. The dev proxy expects 3001 |
| `DB_PATH` | Database file. Default `server/data/app.db` |
| `TRUST_PROXY` | Number of reverse proxies in front, so rate limits apply per visitor |
| `AUTH_RATE_LIMIT` | Login and signup attempts per IP per 15 minutes. Default 10 |

## Improvements I chose

- **One question per screen:** a long form feels smaller, and each question gets full attention.
- **Progress bar:** people can see how much is left, so they are less likely to give up.
- **Previous and Next:** mistakes can be fixed without starting again.
- **Validation on each step:** errors show next to the question that caused them, using the same rules as the server.
- **Review step:** sensitive details can be checked, and edited, before they are submitted.
- **Saved drafts:** a refresh or an expired session does not throw away answers.

## Server layout

```
server/src/
  index.ts, app.ts   start and shutdown, Express setup
  config.ts          environment variables
  db/                connection, schema, seed
  middleware/        requireAuth, errorHandler, rateLimit
  modules/auth/      routes, controller, service, repository, schemas
  modules/surveys/   routes, controller, service, repository
  shared/            answer validation, also imported by the client
```

A request goes from routes to a controller (HTTP), to a service (rules), to a repository (SQL).

## Client layout

```
client/src/
  main.tsx              mounts the app
  app/                  App (router and auth provider), routes
  features/auth/        provider, context, RequireAuth, AuthForm, login and signup pages
  features/survey/      SurveyPage, QuestionField, ReviewAnswers, answers
  features/responses/   list and detail pages, submissions
  components/           shared UI: Layout, LoadState, Spinner
  lib/                  api, useApi, styles, draftStorage, format
```

## Schema

```
users ──< sessions
users ──< submissions >── surveys ──< questions
              │                           │
              └────────< answers >────────┘
```

| Table | Holds |
| --- | --- |
| `users` | Email (unique, case-insensitive) and password hash |
| `sessions` | SHA-256 hash of the session token, user, expiry |
| `surveys` | Slug and title |
| `questions` | Key, position, label, description, type, required, options, and rules (min, max, whole number, no future date) |
| `submissions` | Who submitted which survey, and when |
| `answers` | One row per answered question, value stored as JSON |

Why it looks like this:

- **Questions are data, not columns.** The form, the validation and the review screens are all driven by the `questions` rows, so adding a question or a survey needs no schema change.
- **One row per answer.** Answers can be queried by question, which a single JSON blob per submission would make awkward. A skipped question simply has no row.
- **JSON values.** An answer can be text, a number or a list. JSON keeps the type in one column, so `2` comes back as a number.
- **JSON options.** Options are only ever read together with their question, so a separate table would add joins for no benefit.
- **Constraints in the database.** Foreign keys are on. Deletes cascade from users, surveys and submissions, but a question that has answers cannot be deleted on its own. `CHECK`s cover question types and valid JSON. A submission and its answers are saved in one transaction.
- **ISO 8601 UTC timestamps.** They match `Date.toISOString()` and sort correctly as text.

### Indexes

| Index | Why |
| --- | --- |
| `sessions(user_id)` | Finds a user's sessions when the user is deleted (cascade) |
| `sessions(expires_at)` | Removes expired sessions without scanning the table |
| `submissions(user_id, created_at)` | Lists one user's submissions, newest first |
| `submissions(survey_id)` | Finds a survey's submissions when the survey is deleted (cascade) |
| `answers(question_id)` | Checks for answers before a question is deleted, and supports queries by question |

`UNIQUE` and primary key constraints are indexed automatically. They cover lookups by email, session token and survey slug, a survey's questions in order, and a submission's answers.

## Authentication

- **scrypt** for passwords, with a random 16-byte salt per user. It is deliberately slow and memory-hard, and it ships with Node, so there is no native dependency to install. Hashes are compared in constant time.
- **Sessions in the database, not JWTs.** Logging out deletes the row, so the session stops working immediately. The cost is one indexed lookup per request, which is trivial at this size.
- **Only the token's SHA-256 hash is stored**, so a leaked database does not hand out usable sessions. A fast hash is enough here because the token is 32 random bytes and cannot be guessed.
- **httpOnly cookie**, so page scripts cannot read the token, unlike one kept in `localStorage`. It is `SameSite=Lax` to limit cross-site requests, `Secure` when `NODE_ENV=production`, and expires after 7 days.
- **One login error** for an unknown email and a wrong password. An unknown email still runs a password hash, so response time does not give it away.

Login and signup are rate limited per IP address, counting only failures for login. Helmet sets the security headers, and request bodies are capped at 32 KB.

Every survey and submission route requires a session. Reading someone else's submission returns 404, the same as one that does not exist.

## Trade-offs

- **SQLite through `node:sqlite`.** No database to set up and no native build. It is still experimental in Node 22, its calls block the event loop, and it suits a single server.
- **Shared validation.** The client imports `server/src/shared/validation.ts`, so both sides apply the same rules and show the same messages. The catch is that the client build needs the `server` folder; a shared package would be cleaner.
- **No migrations.** Tables are created if missing and the survey is seeded once. Changes to the schema or to `seed.ts` do not reach an existing database.
- **No survey versioning.** Old submissions show the current question labels, and a question with answers cannot be removed.
- **Drafts stay in the browser tab.** Answers and the current step are saved in `sessionStorage` per user, so a refresh or an expired session does not lose them. Submitting or logging out clears them; closing the tab does too. They are not synced across devices, and an expired session leaves them in the tab until it closes.

## With more time

Before real users, since this collects health and income data:

1. Encrypt sensitive data at rest, add an access log, and let users delete their account and data. Check which privacy rules apply, such as HIPAA.
2. Stop signup revealing which emails are registered (it returns "Email is already registered"), using email verification. Add password reset.
3. Raise the scrypt cost above Node's default and store the parameters with each hash.

Then:

4. Version surveys and add migrations.
5. Make exclusive options such as "None of these" a property of the question instead of a hardcoded label.
6. Add browser tests for the survey flow.
7. Keep rate limit counts in a shared store, so they survive restarts.
