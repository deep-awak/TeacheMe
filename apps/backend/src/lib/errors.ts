export class AppError extends Error {
  public readonly code: string;
  public readonly httpStatus: number;

  constructor(code: string, httpStatus: number, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentification requise.') {
    super('UNAUTHORIZED', 401, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Accès refusé pour ce compte ou ce rôle.') {
    super('FORBIDDEN', 403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Ressource introuvable.') {
    super('NOT_FOUND', 404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflit avec une ressource existante.') {
    super('CONFLICT', 409, message);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporairement indisponible.') {
    super('SERVICE_UNAVAILABLE', 503, message);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Données invalides.') {
    super('VALIDATION_ERROR', 400, message);
  }
}
