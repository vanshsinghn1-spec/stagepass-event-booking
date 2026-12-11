/** Base error class for all domain and business-rule violations. */
export abstract class DomainError extends Error {
  public readonly statusCode: number;

  protected constructor(message: string, statusCode: number) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
  }
}

/** Raised when input violates a business rule (HTTP 400). */
export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, 400);
  }
}

/** Raised when authentication fails or credentials are invalid (HTTP 401). */
export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required') {
    super(message, 401);
  }
}

/** Raised when an authenticated user lacks permission for an action (HTTP 403). */
export class ForbiddenError extends DomainError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403);
  }
}

/** Raised when a requested entity does not exist (HTTP 404). */
export class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message, 404);
  }
}

/** Raised when an operation conflicts with existing state or uniqueness constraints (HTTP 409). */
export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 409);
  }
}
