import { db, one } from "../../db/index.js";

export interface User {
  id: number;
  email: string;
}

export interface UserWithPassword extends User {
  password_hash: string;
}

/** Returns undefined if the email is already registered. */
export function insertUser(
  email: string,
  passwordHash: string,
): User | undefined {
  // ON CONFLICT also covers two signups racing for the same email.
  return one<User>(
    `INSERT INTO users (email, password_hash) VALUES (?, ?)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email`,
    email,
    passwordHash,
  );
}

export function findUserByEmail(email: string): UserWithPassword | undefined {
  return one<UserWithPassword>(
    "SELECT id, email, password_hash FROM users WHERE email = ?",
    email,
  );
}

export function findUserBySession(
  tokenHash: string,
  now: string,
): User | undefined {
  return one<User>(
    `SELECT users.id, users.email
       FROM sessions
       JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
    tokenHash,
    now,
  );
}

export function insertSession(
  tokenHash: string,
  userId: number,
  expiresAt: string,
): void {
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(tokenHash, userId, expiresAt);
}

export function deleteSession(tokenHash: string): void {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export function deleteExpiredSessions(now: string): void {
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
}
