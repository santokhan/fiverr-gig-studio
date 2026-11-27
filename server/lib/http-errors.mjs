// Errors that become JSON responses: { "error": "message" }.

/** Throw this from a route to answer with a specific status, e.g. new HttpError(404, 'Not found'). */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Express error handler (must be registered last). Uses the error's status
 * when it has one (HttpError, or 400 for invalid JSON), otherwise 500.
 */
export function errorHandler(error, _req, res, _next) {
  const status = error.status || error.statusCode || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: error.message });
}
