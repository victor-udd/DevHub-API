import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import userRepository from "./user.repository.js";
import refreshTokenRepository from "../utils/refreshTokenRepository.js";
import {
  InvalidCredentialsError,
  InvalidTokenError,
  UserNotFoundError,
  UsernameTakenError,
} from "../utils/errors.js";

const REFRESH_TTL_MS = 7 * 86_400_000;

// USERS

async function getAllUsers() {
  return userRepository.findAll();
}

async function getUserById(id) {
  const user = await userRepository.findById(id);
  if (!user) throw new UserNotFoundError();
  return user;
}

async function createUser({ username, email, password }) {
  const existing = await userRepository.findByUsername(username);
  if (existing) throw new UsernameTakenError();

  const hashedPassword = await bcrypt.hash(password, 13);
  return userRepository.createUser(username, email, hashedPassword);
}

async function loginUser({ email, password }) {
  const user = await userRepository.findByEmail(email);
  if (!user) throw new InvalidCredentialsError();

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) throw new InvalidCredentialsError();

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);
  await refreshTokenRepository.saveToken(user.id, refreshToken, expiresAt);

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, username: user.username, email: user.email },
  };
}

async function updateUser(id, fields) {
  const existing = await userRepository.findById(id);
  if (!existing) throw new UserNotFoundError();

  const updateFields = { ...fields };
  if (updateFields.password) {
    updateFields.password = await bcrypt.hash(updateFields.password, 13);
  }

  return userRepository.updateUser(id, updateFields);
}

async function deleteUser(id) {
  const deleted = await userRepository.deleteUser(id);
  if (!deleted) throw new UserNotFoundError();
  return deleted;
}

async function logoutUser(refreshToken) {
  if (refreshToken) {
    await refreshTokenRepository.deleteToken(refreshToken);
  }
}

async function logoutAllDevices(userId) {
  await refreshTokenRepository.deleteAllForUser(userId);
}

function generateAccessToken(user) {
  return jwt.sign(
    { userId: user.id, username: user.username },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" }
  );
}

function generateRefreshToken(user) {
  // Without a unique jti, two tokens signed in the same second for the same
  // user would be identical strings, and rotation could not tell them apart.
  return jwt.sign(
    { userId: user.id, jti: randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
}

async function refreshAccessToken(refreshToken) {
  if (!refreshToken) throw new InvalidTokenError("Refresh token required");

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new InvalidTokenError("Invalid or expired refresh token");
  }

  const user = await userRepository.findById(decoded.userId);
  if (!user) throw new UserNotFoundError();

  // Single-use rotation is atomic: consume the presented token and insert the
  // replacement in one transaction. If the token is missing (already used,
  // revoked, or never issued), treat it as reuse and revoke all sessions.
  const newRefreshToken = generateRefreshToken(user);
  const rotated = await refreshTokenRepository.rotateToken(
    refreshToken,
    decoded.userId,
    newRefreshToken,
    new Date(Date.now() + REFRESH_TTL_MS)
  );

  if (!rotated) {
    await refreshTokenRepository.deleteAllForUser(decoded.userId);
    throw new InvalidTokenError("Refresh token not recognized");
  }

  return {
    accessToken: generateAccessToken(user),
    refreshToken: newRefreshToken,
  };
}

export default {
  getAllUsers,
  getUserById,
  createUser,
  loginUser,
  updateUser,
  deleteUser,
  logoutUser,
  logoutAllDevices,
  refreshAccessToken,
};
