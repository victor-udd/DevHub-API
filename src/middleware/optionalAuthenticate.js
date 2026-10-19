import jwt from 'jsonwebtoken';

function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(authHeader.split(' ')[1], process.env.JWT_ACCESS_SECRET);
    } catch {

    }
  }
  next();
}

export default optionalAuthenticate;