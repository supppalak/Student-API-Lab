import { body, param } from 'express-validator';
import { Router } from 'express';
import {
  createStudent,
  deleteStudent,
  getStudent,
  listStudents,
  patchStudent,
  replaceStudent,
} from '../controllers/studentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validationErrors } from '../middleware/validation.js';

const router = Router();

function studentFields(required = false) {
  const field = (name) => (required ? body(name).exists() : body(name).optional());

  return [
    field('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
    field('rollNumber').trim().isLength({ min: 1, max: 30 }).withMessage('Roll number is required'),
    field('email').trim().isEmail().withMessage('Enter a valid email address'),
    body('marks').optional().isArray().withMessage('Marks must be an array'),
    body('marks.*.subject').optional().isString().trim().notEmpty().withMessage('Subject is required'),
    body('marks.*.score').optional().isFloat({ min: 0, max: 100 }).withMessage('Score must be 0–100'),
    body('enrolledAt').optional().isISO8601().withMessage('Enrollment date is invalid'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  ];
}

const studentId = [param('id').isMongoId().withMessage('Invalid student id')];

router.get('/', listStudents);
router.get('/:id', studentId, validationErrors, getStudent);
router.post('/', protect, studentFields(true), validationErrors, createStudent);
router.put(
  '/:id',
  protect,
  studentId,
  studentFields(true),
  validationErrors,
  replaceStudent,
);
router.patch('/:id', protect, studentId, studentFields(), validationErrors, patchStudent);
router.delete('/:id', protect, studentId, validationErrors, deleteStudent);

export default router;
