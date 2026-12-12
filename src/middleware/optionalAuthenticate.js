import jwt from "jsonwebtoken";

// Same as authenticate, but a missing or bad token is not an error: it simply
// means the request is anonymous (public articles, own drafts).
function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      req.user = jwt.verify(
        authHeader.split(" ")[1],
        process.env.JWT_ACCESS_SECRET
      );
    } catch {
      // ignore: treat as anonymous
    }
  }
  next();
}

export default optionalAuthenticate;
