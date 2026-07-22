import userRepository from '../repositories/userRepository';
import AppError from '../utils/AppError';

async function createUser(req, res, next) {
  try {
    const { username, email } = req.body;
    const existing = await userRepository.findByUsername(username);

    if (existing) {
      throw new AppError('Username already taken', 409);
    }

    const user = await userRepository.createUser(username, email);

    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

export default { createUser };