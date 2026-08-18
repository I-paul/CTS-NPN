export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(message: string, statusCode: number, code?: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Helper classes for standard error types
export class BadRequestError extends AppError {
  constructor(message: string = 'Invalid Request', code?: string) {
    super(message, 400, code);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthenticated', code?: string) {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Unauthorized', code?: string) {
    super(message, 403, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Not Found', code?: string) {
    super(message, 404, code);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Invalid State', code?: string) {
    super(message, 409, code);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate Limited', code?: string) {
    super(message, 429, code);
  }
}

export class BadGatewayError extends AppError {
  constructor(message: string = 'Service Unavailable (Upstream Error)', code?: string) {
    super(message, 502, code);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service Unavailable', code?: string) {
    super(message, 503, code);
  }
}

export class GatewayTimeoutError extends AppError {
  constructor(message: string = 'Downstream Timeout', code?: string) {
    super(message, 504, code);
  }
}
