import app from "./app.js";
import dotenv from "dotenv";
import cors from "cors";
import pool from "./config/db.js";

dotenv.config();

app.use(cors());

const PORT = process.env.PORT || 4001;
app.listen(PORT, () => {
  console.log(`Server started at http://localhost:${PORT}`);
});
