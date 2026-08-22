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

async function updateUser(id, fields) {
  const existing = await userRepository.findById(id);
  if (!existing) throw new AppError("User not found", 404);

  const updated = await userRepository.updateUser(id, fields);
  return updated;
}

async function deleteUser(id) {
  const deleted = await userRepository.deleteUser(id);
  if (!deleted) throw new AppError("User not found", 404);
  return deleted;
}

export default {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
};
