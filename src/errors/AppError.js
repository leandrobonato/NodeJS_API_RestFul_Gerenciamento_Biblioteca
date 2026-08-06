class AppError extends Error {
  constructor(message, statusCode = 400, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }

  static notFound(resource = 'Recurso') {
    return new AppError(`${resource} não encontrado`, 404);
  }

  static conflict(message, details) {
    return new AppError(message, 409, details);
  }

  static badRequest(message, details) {
    return new AppError(message, 400, details);
  }

  static unprocessable(message, details) {
    return new AppError(message, 422, details);
  }
}

module.exports = AppError;
