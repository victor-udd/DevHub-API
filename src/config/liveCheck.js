import express from "express";
import pool from "./db.js";
import logger from "./logger.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "UP",
      database: "connected",
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error({ err: error }, "Health check failed");

    res.status(503).json({
      status: "DOWN",
      database: "error",
      message: error.message,
    });
  }
});

export default router;
