import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { authRouter } from "./auth.js";
import { surveysRouter } from "./surveys.js";

export const app = express();

app.disable("x-powered-by");
// Behind a reverse proxy, set TRUST_PROXY to the number of proxies. Without it
// every visitor appears to share the proxy's address, and so one rate limit.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

app.use(helmet());
// The largest valid body is a submission with a 5,000 character answer.
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api", surveysRouter);

if (process.env.NODE_ENV === "production") {
  const clientDir = fileURLToPath(
    new URL("../../client/dist/", import.meta.url),
  );
  if (!existsSync(`${clientDir}index.html`)) {
    throw new Error("client/dist is missing. Run `npm run build` first.");
  }

  app.use(express.static(clientDir));
  // Page URLs such as /responses/3 are routed by the client.
  app.use((req, res, next) => {
    const isPage =
      req.method === "GET" &&
      !/^\/(api|assets)(\/|$)/i.test(req.path) &&
      req.accepts("html");
    if (!isPage) {
      next();
      return;
    }
    res.sendFile("index.html", { root: clientDir });
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  // Body parser errors (bad JSON, too large) carry a 4xx status.
  const status: unknown = err?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    res.status(status).json({ error: "Invalid request" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(errorHandler);
