import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { isProduction, TRUST_PROXY } from "./config.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { surveysRouter } from "./modules/surveys/surveys.routes.js";

export const app = express();

app.disable("x-powered-by");
// Behind a reverse proxy, set TRUST_PROXY to the number of proxies. Without it
// every visitor appears to share the proxy's address, and so one rate limit.
if (TRUST_PROXY) {
  app.set("trust proxy", Number(TRUST_PROXY));
}

app.use(helmet());
// The largest valid body is a submission with a 5,000 character answer.
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api", surveysRouter);

if (isProduction) {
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

app.use(notFound);
app.use(errorHandler);
