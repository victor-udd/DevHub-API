// middleware/authorizeOwner.js
function authorizeOwner(req, res, next) {
  if (Number(req.params.id) !== req.user.userId) {
    return next({ status: 403, message: "Forbidden from accessing this data" });
  }
  next();
}

export default authorizeOwner;