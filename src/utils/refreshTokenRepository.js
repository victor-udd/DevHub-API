import { createHash } from "node:crypto";
import pool from "../config/db.js";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function saveToken(userId, token, expiresAt) {
  const tokenHash = hashToken(token);
  const result = await pool.query(
    "INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3) RETURNING id",
    [userId, tokenHash, expiresAt]
  );
  return result.rows[0];
}

async function findToken(token) {
  const tokenHash = hashToken(token);
  const result = await pool.query(
    "SELECT * FROM refresh_tokens WHERE token = $1",
    [tokenHash]
  );
  return result.rows[0];
}

async function deleteToken(token) {
  const tokenHash = hashToken(token);
  const result = await pool.query(
    "DELETE FROM refresh_tokens WHERE token = $1 RETURNING id",
    [tokenHash]
  );
  return result.rows[0];
}

async function deleteAllForUser(userId) {
  await pool.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
}

// Atomically consume a refresh token and replace it with a new one.
// Returns the consumed row when successful, or null when the token was not
// found (already used/revoked/wrong user) so the caller can treat it as reuse.
async function rotateToken(oldToken, userId, newToken, expiresAt) {
  const oldHash = hashToken(oldToken);
  const newHash = hashToken(newToken);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const consumed = await client.query(
      "DELETE FROM refresh_tokens WHERE token = $1 AND user_id = $2 RETURNING id, user_id",
      [oldHash, userId]
    );
    if (!consumed.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }
    await client.query(
      "INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)",
      [userId, newHash, expiresAt]
    );
    await client.query("COMMIT");
    return consumed.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export default {
  saveToken,
  findToken,
  deleteToken,
  deleteAllForUser,
  rotateToken,
};
