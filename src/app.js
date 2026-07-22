import express from "express";

import userRoutes from "./users/users.routes.js";

const app = express();
app.use(express.json());

// ROUTES
app.use("api/v1/users", userRoutes);

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'Something went wrong';
  console.error(err);
  res.status(status).json({ error: message });
});

export default app;
