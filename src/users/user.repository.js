import db from "../config/db";

async function findByUsername(username) {
  const result = await db.query("SELECT * FROM users WHERE username = $1", [
    username,
  ]);
  return result.rows[0];
}

async function createUser(username, email) {
  const result = await db.query(
    "INSERT INTO users (username, email) VALUES ($1, $2) RETURNING *",
    [username, email]
  );
  return result.rows[0];
}

export default { findByUsername, createUser };
