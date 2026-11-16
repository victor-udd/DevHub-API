// Fail fast: validates every required variable before anything else loads.
import "./config/env.js";
import app from "./app.js";
import pool from "./config/db.js";
import prisma from "./config/prismaClient.js";
import redis from "./config/redisClient.js";
import logger from "./config/logger.js";

const PORT = process.env.PORT || 4001;

const server = app.listen(PORT, () => {
  logger.info(`Server started at http://localhost:${PORT}`);
});

// Graceful shutdown helper: stop accepting connections, then close every pool.
async function shutdown(code = 0) {
  logger.info("Shutting down server...");
  try {
    await pool.end();
    await prisma.$disconnect();
    redis.disconnect();
    server.close(() => {
      logger.info("Server closed");
      process.exit(code);
    });
  } catch (err) {
    logger.error({ err }, "Error during shutdown");
    process.exit(1);
  }
}

process.on("unhandledRejection", (reason, promise) => {
  logger.error({ reason, promise }, "Unhandled rejection");
  shutdown(1);
});

process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception");
  shutdown(1);
});

process.on("SIGTERM", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));

export default server;
