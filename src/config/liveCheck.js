import express from "express";
import pool from "./db.js";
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
    console.error("Health check failed:", error);

    res.status(503).json({
      status: "DOWN",
      database: "error",
      message: error.message,
    });
  }
});

export default router;
