import { configDotenv } from "dotenv";
import express from "express";
import liveCheck from "./config/liveCheck.js";
import errorHandler from "./middleware/errorHandler.js";
import userRoutes from "./users/users.routes.js";
import articleRoutes from "./articles/article.routes.js";
import resourceRoutes from "./resources/resource.routes.js";
import { linkRouter, redirectRouter } from "./links/link.routes.js";
import router from "./github/github.routes.js";
import { generalLimiter } from "./middleware/rateLimiters.js";

const app = express();
app.use(express.json());
app.use(generalLimiter);

if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

// ROUTES
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/articles", articleRoutes);
app.use("/api/v1/resources", resourceRoutes);
app.use("/api/v1/links", linkRouter);
app.use("/api/v1/github", router);

// DB Health check
app.use("/live", liveCheck);

app.use("/", redirectRouter);

// GENERAL ERROR HANDLING
app.use(errorHandler);

export default app;
