// middleware/authorizeOwner.js
function authorizeOwner(req, res, next) {
  if (Number(req.params.id) !== req.user.userId) {
    return next({ status: 403, message: "Forbidden: cannot access another user's data" });
  }
  next();
}

export default authorizeOwner;