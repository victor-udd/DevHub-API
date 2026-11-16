import pool from "../config/db.js";

async function saveToken(userId, token, expiresAt) {
  const result = await pool.query(
    "INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3) RETURNING id",
    [userId, token, expiresAt]
  );
  return result.rows[0];
}

async function findToken(token) {
  const result = await pool.query(
    "SELECT * FROM refresh_tokens WHERE token = $1",
    [token]
  );
  return result.rows[0];
}

async function deleteToken(token) {
  const result = await pool.query(
    "DELETE FROM refresh_tokens WHERE token = $1 RETURNING id",
    [token]
  );
  return result.rows[0];
}

async function deleteAllForUser(userId) {
  await pool.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
}

export default { saveToken, findToken, deleteToken, deleteAllForUser };
