import pool from "../config/db.js";

async function findAll() {
  const result = await pool.query(
    "SELECT id, username, email, created_at FROM users ORDER BY id"
  );
  return result.rows;
}

async function findById(id) {
  const result = await pool.query(
    "SELECT id, username, email, created_at FROM users WHERE id = $1",
    [id]
  );
  return result.rows[0];
}

async function findByUsername(username) {
  const result = await pool.query("SELECT * FROM users WHERE username = $1", [
    username,
  ]);
  return result.rows[0];
}

async function findByEmail(email) {
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [
    email,
  ]);
  return result.rows[0];
}

async function createUser(username, email, hashedPassword) {
  const result = await pool.query(
    "INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email, created_at",
    [username, email, hashedPassword]
  );
  return result.rows[0];
}

async function updateUser(id, { username, email, password }) {
  const result = await pool.query(
    `UPDATE users
     SET username = COALESCE($1, username),
         email = COALESCE($2, email),
         password = COALESCE($3, password)
     WHERE id = $4
     RETURNING id, username, email, created_at`,
    [username, email, password, id]
  );
  return result.rows[0];
}

async function deleteUser(id) {
  const result = await pool.query(
    "DELETE FROM users WHERE id = $1 RETURNING id",
    [id]
  );
  return result.rows[0];
}

async function deleteExpired() {
  await pool.query("DELETE FROM refresh_tokens WHERE expires_at < NOW()");
}

export default {
  findAll,
  findById,
  findByUsername,
  findByEmail,
  createUser,
  updateUser,
  deleteUser,
  deleteExpired,
};
