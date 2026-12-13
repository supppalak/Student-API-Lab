import { validationResult } from 'express-validator';

export function validationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  return res.status(400).json({
    success: false,
    message: errors.array()[0].msg,
    errors: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
  });
}
