import express from "express";
import userRoutes from "./users/users.routes.js";
import liveCheck from "./config/liveCheck.js";

const app = express();
app.use(express.json());

// ROUTES
app.use("/api/v1/users", userRoutes);

// DB Health check
app.use("/live", liveCheck);

// GENERAL ERROR HANDLING
app.use((err, req, res) => {
  const status = err.status || 500;
  const message = err.message || "Something went wrong";
  console.error(err);
  res.status(status).json({ error: message });
});

export default app;
