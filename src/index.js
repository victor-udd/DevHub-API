import app from './app.js';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
dotenv.config();

app.use(cors({
  origin: ["http://localhost:5500", "http://127.0.0:5500"]
}))

const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`Server started at http://localhost:${PORT}`);
});

