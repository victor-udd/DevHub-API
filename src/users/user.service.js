import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import userRepository from "./user.repository.js";
import AppError from "../utils/appError.js";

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
  console.log(hashedPassword)
  return userRepository.createUser(username, email, hashedPassword);
}

async function loginUser({ email, password }) {
  const user = await userRepository.findByEmail(email);
  if (!user) throw new AppError("Invalid credentials", 401);

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) throw new AppError("Invalid credentials", 401);

  const token = jwt.sign(
    { userId: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  return {
    token,
    user: { id: user.id, username: user.username, email: user.email },
  };
}

async function updateUser(id, fields) {
  const existing = await userRepository.findById(id);
  if (!existing) throw new AppError('User not found', 404);
  return userRepository.updateUser(id, fields);
}

async function deleteUser(id) {
  const deleted = await userRepository.deleteUser(id);
  if (!deleted) throw new AppError("User not found", 404);
  return deleted;
}

export default {
  getAllUsers,
  getUserById,
  createUser,
  loginUser,
  updateUser,
  deleteUser,
};
