import userRepository from "./user.repository.js";
import userService from "./user.service.js";
import AppError from "../utils/appError.js";

async function createUser(req, res, next) {
  try {
    const { username, email } = req.body;
    const existing = await userRepository.findByUsername(username);

    if (existing) {
      throw new AppError("Username already taken", 409);
    }

    const user = await userRepository.createUser(username, email);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
} // return to implement password

// Get users

async function getEveryUser(req, res, next) {
  try {
    const users = await userService.getAllUsers();
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    const user = await userService.getUserById(req.params.id);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const user = await userService.updateUser(req.params.id, req.body);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
}
async function deleteUser(req, res, next) {
  try {
    const user = await userService.deleteUser(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export default {
  createUser,
  getEveryUser,
  getUserById,
  updateUser,
  deleteUser,
};
