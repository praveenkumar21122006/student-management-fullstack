import { Router } from 'express';
import {
  healthCheck,
  getMeta,
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} from '../controllers/studentsController.js';
import { validateCreateStudent, validateUpdateStudent } from '../middleware/validateStudent.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/health', asyncHandler(healthCheck));
router.get('/meta', asyncHandler(getMeta));
router.get('/students', asyncHandler(getStudents));
router.get('/students/:id', asyncHandler(getStudentById));
router.post('/students', validateCreateStudent, asyncHandler(createStudent));
router.put('/students/:id', validateUpdateStudent, asyncHandler(updateStudent));
router.patch('/students/:id', validateUpdateStudent, asyncHandler(updateStudent));
router.delete('/students/:id', asyncHandler(deleteStudent));

export default router;
