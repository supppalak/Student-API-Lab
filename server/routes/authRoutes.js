import { body } from 'express-validator';
import { Router } from 'express';
import { login, refresh, register } from '../controllers/authController.js';
import { validationErrors } from '../middleware/validation.js';

const router = Router();

router.post(
  '/register',
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be 8–72 characters'),
  validationErrors,
  register,
);

router.post(
  '/login',
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validationErrors,
  login,
);

router.post('/refresh', refresh);

export default router;
