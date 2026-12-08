import { app } from "./app.js";
import { db } from "./db.js";

const PORT = 3001;
const SHUTDOWN_TIMEOUT_MS = 10_000;

const server = app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${PORT}`);
});

function shutdown(signal: string): void {
  if (!server.listening) return; // Already shutting down.
  console.log(`${signal} received, shutting down`);

  // Requests in progress may finish, but not hold the process open forever.
  setTimeout(() => server.closeAllConnections(), SHUTDOWN_TIMEOUT_MS).unref();
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
