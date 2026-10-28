import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import userRepository from "./user.repository.js";
import refreshTokenRepository from "../utils/refreshTokenRepository.js";
import AppError from "../utils/appError.js";

// USERS

async function getAllUsers() {
  return userRepository.findAll();
}

async function getUserById(id) {
  const user = await userRepository.findById(id);
  if (!user) throw new AppError("User not found", 404);
  return user;
}

async function createUser({ username, email, password }) {
  const existing = await userRepository.findByUsername(username);
  if (existing) throw new AppError("Username already taken", 409);

  const hashedPassword = await bcrypt.hash(password, 13);
  console.log(hashedPassword);
  return userRepository.createUser(username, email, hashedPassword);
}

async function loginUser({ email, password }) {
  const user = await userRepository.findByEmail(email);
  if (!user) throw new AppError("Invalid credentials", 401);

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) throw new AppError("Invalid credentials", 401);

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await refreshTokenRepository.saveToken(user.id, refreshToken, expiresAt);

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, username: user.username, email: user.email },
  };
}

async function updateUser(id, fields) {
  const existing = await userRepository.findById(id);
  if (!existing) throw new AppError("User not found", 404);

  const updateFields = { ...fields };
  if (updateFields.password) {
    updateFields.password = await bcrypt.hash(updateFields.password, 13);
  }

  return userRepository.updateUser(id, updateFields);
}

async function deleteUser(id) {
  const deleted = await userRepository.deleteUser(id);
  if (!deleted) throw new AppError("User not found", 404);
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
  return jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: "7d",
  });
}

async function refreshAccessToken(refreshToken) {
  if (!refreshToken) throw new AppError("Refresh token required", 401);

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const stored = await refreshTokenRepository.findToken(refreshToken);
  if (!stored) throw new AppError("Refresh token not recognized", 401);

  const user = await userRepository.findById(decoded.userId);
  if (!user) throw new AppError("User not found", 404);

  const newAccessToken = generateAccessToken(user);
  return { accessToken: newAccessToken };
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
