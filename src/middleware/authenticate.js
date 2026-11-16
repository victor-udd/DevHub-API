import jwt from "jsonwebtoken";
import { InvalidTokenError } from "../utils/errors.js";

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return next(new InvalidTokenError("No token provided"));
  }

  const token = authHeader.split(" ")[1];

  try {
    req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    next();
  } catch {
    next(new InvalidTokenError("Invalid or expired token"));
  }
}

export default authenticate;
