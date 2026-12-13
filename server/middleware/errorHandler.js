export function notFound(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'Route not found' });
  }
  return next();
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ success: false, message: error.message });
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || { field: 1 })[0];
    return res.status(409).json({ success: false, message: `${field} is already in use` });
  }

  console.error(error);
  return res.status(500).json({ success: false, message: 'Internal server error' });
}
