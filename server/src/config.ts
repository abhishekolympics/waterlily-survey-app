import { fileURLToPath } from "node:url";

// Every environment variable the server reads is listed here.
export const NODE_ENV = process.env.NODE_ENV ?? "development";
export const isProduction = NODE_ENV === "production";

export const PORT = Number(process.env.PORT) || 3001;

// A relative DB_PATH is resolved from the directory the server is started in.
export const DB_PATH =
  process.env.DB_PATH ||
  fileURLToPath(new URL("../data/app.db", import.meta.url));

/** Number of reverse proxies in front of the server, if any. */
export const TRUST_PROXY = process.env.TRUST_PROXY;

/** Login and signup attempts allowed per IP address in each window. */
export const AUTH_RATE_LIMIT = Number(process.env.AUTH_RATE_LIMIT) || 10;
