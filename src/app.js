import express from "express";
import userRoutes from "./users/users.routes.js";
import liveCheck from "./config/liveCheck.js";
import errorHandler from "./middleware/errorHandler.js";
import articleRoutes from "./articles/article.routes.js"

const app = express();
app.use(express.json());

// ROUTES
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/articles", articleRoutes);

// DB Health check
app.use("/live", liveCheck);

// GENERAL ERROR HANDLING
app.use(errorHandler);

export default app;
