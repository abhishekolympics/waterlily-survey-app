import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import * as repository from "./auth.repository.js";
import type { User } from "./auth.repository.js";

export const SESSION_COOKIE = "session";
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const KEY_LENGTH = 64;

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
) => Promise<Buffer>;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(key, await scryptAsync(password, salt, key.length));
}

// Checked when the email is unknown, so both login failures take as long.
const dummyHash = await hashPassword(randomBytes(32).toString("hex"));

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Returns undefined if the email is already registered. */
export async function register(
  email: string,
  password: string,
): Promise<User | undefined> {
  const user = repository.insertUser(email, await hashPassword(password));
  return user && { id: user.id, email: user.email };
}

/** Returns undefined for an unknown email or a wrong password. */
export async function authenticate(
  email: string,
  password: string,
): Promise<User | undefined> {
  const user = repository.findUserByEmail(email);
  const valid = await verifyPassword(password, user?.password_hash ?? dummyHash);
  return user && valid ? { id: user.id, email: user.email } : undefined;
}

/** Returns the new session token. Only its hash is stored. */
export function createSession(userId: number): string {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();

  repository.deleteExpiredSessions(new Date(now).toISOString());
  repository.insertSession(
    hashToken(token),
    userId,
    new Date(now + SESSION_MS).toISOString(),
  );
  return token;
}

export function findSessionUser(token: string): User | undefined {
  const user = repository.findUserBySession(
    hashToken(token),
    new Date().toISOString(),
  );
  return user && { id: user.id, email: user.email };
}

export function endSession(token: string): void {
  repository.deleteSession(hashToken(token));
}
