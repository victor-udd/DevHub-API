import app from "./app.js";
import dotenv from "dotenv";
import cors from "cors";
import pool from "./config/db.js";

dotenv.config();

app.use(cors());

const PORT = process.env.PORT || 4001;
const server = app.listen(PORT, () => {
  console.log(`Server started at http://localhost:${PORT}`);
});

// Graceful shutdown helper
async function shutdown(code = 0) {
  console.log("Shutting down server...");
  try {
    await pool.end();
    server.close(() => {
      console.log("Server closed");
      process.exit(code);
    });
  } catch (err) {
    console.error("Error during shutdown", err);
    process.exit(1);
  }
}

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  shutdown(1);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  shutdown(1);
});
