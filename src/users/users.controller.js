import userRepository from "./user.repository.js";
import userService from "./user.service.js";
import AppError from "../utils/appError.js";

async function createUser(req, res, next) {
  try {
    const result = await userService.createUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function loginUser(req, res, next) {
  try {
    const result = await userService.loginUser(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

// Get users

async function getAllUsers(req, res, next) {
  try {
    const users = await userService.getAllUsers();
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    if (Number(req.params.id) !== req.user.userId) {
      return next({ status: 403, message: "Forbidden: cannot access another user's data" });
    }
    const user = await userService.getUserById(req.params.id);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    if (Number(req.params.id) !== req.user.userId) {
      return next({ status: 403, message: 'Forbidden: cannot access another user\'s data' });
    }
    const user = await userService.updateUser(req.params.id, req.body);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
}
async function deleteUser(req, res, next) {
  try {
    if (Number(req.params.id) !== req.user.userId) {
      return next({ status: 403, message: 'Forbidden: cannot access another user\'s data' });
    }
    const user = await userService.deleteUser(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    const result = await userService.refreshAccessToken(refreshToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    await userService.logoutUser(refreshToken);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function logoutAll(req, res, next) {
  try {
    await userService.logoutAllDevices(req.user.userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export default {
  createUser,
  loginUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  refresh,  
  logout,
  logoutAll
};
