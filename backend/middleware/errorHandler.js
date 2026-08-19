// Centralized error handler. Any controller that calls next(err) or throws
// inside an async wrapper ends up here, keeping error responses consistent.
function errorHandler(err, req, res, next) {
  console.error(err.stack || err);

  const status = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

// Wraps async route handlers so rejected promises are forwarded to errorHandler
// instead of crashing the process or hanging the request.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { errorHandler, asyncHandler };
