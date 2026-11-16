import { ForbiddenError } from "../utils/errors.js";

function authorizeOwner(req, res, next) {
  if (Number(req.params.id) !== req.user.userId) {
    return next(new ForbiddenError("Forbidden from accessing this data"));
  }
  next();
}

export default authorizeOwner;
