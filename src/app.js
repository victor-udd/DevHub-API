import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";
import logger from "./config/logger.js";
import { generalLimiter } from "./middleware/rateLimiters.js";
import errorHandler from "./middleware/errorHandler.js";
import webhookRouter from "./webhooks/github.webhook.js";
import liveCheck from "./config/liveCheck.js";
import userRoutes from "./users/users.routes.js";
import articleRoutes from "./articles/article.routes.js";
import resourceRoutes from "./resources/resource.routes.js";
import { linkRouter, redirectRouter } from "./links/link.routes.js";
import githubRoutes from "./github/github.routes.js";

const app = express();

// behind Nginx every request looks like one IP unless we trust the proxy
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

// REQUEST LOGGING + IDS (X-Request-Id on every response, same id in every log line)
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = req.headers["x-request-id"] || randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    autoLogging: { ignore: (req) => req.url === "/health" },
  })
);

app.use(helmet());
app.use(cors());
app.use(generalLimiter);

// WEBHOOKS: must be mounted before express.json(), they need the raw body
app.use("/api/v1/webhooks", webhookRouter);

app.use(express.json({ limit: "10kb" }));

// ROUTES
app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/articles", articleRoutes);
app.use("/api/v1/resources", resourceRoutes);
app.use("/api/v1/links", linkRouter);
app.use("/api/v1/github", githubRoutes);

// DB Health check
app.use("/live", liveCheck);

// last, so it never shadows another route
app.use("/", redirectRouter);

// GENERAL ERROR HANDLING
app.use(errorHandler);

export default app;
