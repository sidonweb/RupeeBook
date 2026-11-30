// Errors thrown on purpose, with a message that is safe to show the client.
// `code` is a stable machine-readable reason (e.g. INSUFFICIENT_STOCK) so the
// client and the voice assistant can react without parsing messages.
export default class AppError extends Error {
  constructor(statusCode, message, details, code) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
  }

  static badRequest(message, details, code = 'VALIDATION_FAILED') {
    return new AppError(400, message, details, code);
  }

  static notFound(message = 'Not found', code = 'NOT_FOUND') {
    return new AppError(404, message, undefined, code);
  }
}
