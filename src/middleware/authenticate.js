// import jwt from "jsonwebtoken";
// import AppError from "../utils/appError.js";

// function authenticate(req, res, next) {
//   const authHeader = req.headers.authorization;
//   if (
//     !authHeader ||
//     typeof authHeader !== "string" ||
//     !authHeader.startsWith("Bearer ")
//   ) {
//     return next(new AppError("No token provided", 401));
//   }

//   const token = authHeader.split(" ")[1];

//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     req.user = decoded;
//     next();
//   } catch (err) {
//     return next(new AppError("Invalid or expired token", 401));
//   }
// }

// export default authenticate;


import jwt from 'jsonwebtoken';

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next({ status: 401, message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET); // note: ACCESS secret
    req.user = decoded;
    next();
  } catch (err) {
    next({ status: 401, message: 'Invalid or expired token' });
  }
}

export default authenticate;