import AppError from "./appError.js";

// Generic HTTP classes: one place to change if a status or default message moves.
export class BadRequestError extends AppError {
  constructor(message = "Bad request") {
    super(message, 400);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found") {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflict") {
    super(message, 409);
  }
}

export class GoneError extends AppError {
  constructor(message = "Gone") {
    super(message, 410);
  }
}

export class UnprocessableError extends AppError {
  constructor(message = "Unprocessable request") {
    super(message, 422);
  }
}

export class UpstreamError extends AppError {
  constructor(message = "Upstream service failed") {
    super(message, 502);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = "Service temporarily unavailable") {
    super(message, 503);
  }
}

// Domain-specific errors read well at the call site and keep the status out of
// the business logic, e.g. `throw new ArticleNotFoundError()`.
export class ArticleNotFoundError extends NotFoundError {
  constructor() {
    super("Article not found");
  }
}

export class SlugTakenError extends ConflictError {
  constructor() {
    super("An article with this title already exists");
  }
}

export class LinkNotFoundError extends NotFoundError {
  constructor() {
    super("Link not found");
  }
}

export class LinkExpiredError extends GoneError {
  constructor() {
    super("Link has expired");
  }
}

export class ResourceNotFoundError extends NotFoundError {
  constructor() {
    super("Resource not found");
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super("User not found");
  }
}

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super("Invalid credentials");
  }
}

export class UsernameTakenError extends ConflictError {
  constructor() {
    super("Username already taken");
  }
}

export class InvalidTokenError extends UnauthorizedError {
  constructor(message = "Invalid or expired token") {
    super(message);
  }
}

export class GitHubUserNotFoundError extends NotFoundError {
  constructor() {
    super("GitHub user not found");
  }
}
