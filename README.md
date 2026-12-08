# Care Intake

A long-term care intake survey. Users sign up, answer one question per screen, review their answers, submit, and can read their past submissions.

- **Server:** Express 5, TypeScript, SQLite (`node:sqlite`), Zod
- **Client:** React 19, React Router, Tailwind CSS, Vite

## How to run

You need **Node 22.22 or newer**.

Start the server and the client in two terminals.

```bash
# Terminal 1: API on http://localhost:3001
cd server
npm install
npm run dev
```

```bash
# Terminal 2: app on http://localhost:5173
cd client
npm install
npm run dev
```

Open http://localhost:5173 and create an account. Vite proxies `/api` to the server, so the session cookie works without any CORS setup.

The database is created at `server/data/app.db` on first start, and the survey is seeded if it is missing. To start over, stop the server and delete `server/data/`.

Node 22 prints a warning that SQLite is experimental. It is expected.

### Checks

```bash
cd server && npm test                      # answer validation tests
cd client && npm run build && npm run lint # type check, build, lint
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

## Authentication

- **scrypt** for passwords, with a random 16-byte salt per user. It is deliberately slow and memory-hard, and it ships with Node, so there is no native dependency to install. Hashes are compared in constant time.
- **Sessions in the database, not JWTs.** Logging out deletes the row, so the session stops working immediately. The cost is one indexed lookup per request, which is trivial at this size.
- **Only the token's SHA-256 hash is stored**, so a leaked database does not hand out usable sessions. A fast hash is enough here because the token is 32 random bytes and cannot be guessed.
- **httpOnly cookie**, so page scripts cannot read the token, unlike one kept in `localStorage`. It is `SameSite=Lax` to limit cross-site requests, `Secure` when `NODE_ENV=production`, and expires after 7 days.
- **One login error** for an unknown email and a wrong password. An unknown email still runs a password hash, so response time does not give it away.

Every survey and submission route requires a session. Reading someone else's submission returns 404, the same as one that does not exist.

## Trade-offs

- **SQLite through `node:sqlite`.** No database to set up and no native build. It is still experimental in Node 22, its calls block the event loop, and it suits a single server.
- **Shared validation.** The client imports `server/src/validation.ts`, so both sides apply the same rules and show the same messages. The catch is that the client build needs the `server` folder; a shared package would be cleaner.
- **No migrations.** Tables are created if missing and the survey is seeded once. Changes to the schema or to `seed.ts` do not reach an existing database.
- **No survey versioning.** Old submissions show the current question labels, and a question with answers cannot be removed.
- **Drafts live in memory.** A refresh or leaving the page clears an unfinished survey.

## With more time

Before real users, since this collects health and income data:

1. Rate limit login and signup.
2. Encrypt sensitive data at rest, add an access log, and let users delete their account and data. Check which privacy rules apply, such as HIPAA.
3. Stop signup revealing which emails are registered (it returns "Email is already registered"), using email verification. Add password reset.
4. Raise the scrypt cost above Node's default and store the parameters with each hash.

Then:

5. Save drafts in `sessionStorage`, and send users to log in when a session expires mid-use. Today they see "Not authenticated".
6. Version surveys and add migrations.
7. Make exclusive options such as "None of these" a property of the question instead of a hardcoded label.
8. Add API tests for auth and ownership, and browser tests for the survey flow.
9. Serve the built client in production, behind HTTPS.
