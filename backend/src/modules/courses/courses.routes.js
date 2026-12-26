import { Router } from 'express';
import {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  toggleCourseStatus,
} from './courses.controller.js';
import { protect, authorizeRoles } from '../../middlewares/auth.middleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

// All logged-in roles can browse courses (Learners see active only)
router.get('/', listCourses);
router.get('/:id', getCourseById);

// Admin only: create, edit, toggle active status
router.post('/', authorizeRoles('Admin'), createCourse);
router.put('/:id', authorizeRoles('Admin'), updateCourse);
router.patch('/:id/status', authorizeRoles('Admin'), toggleCourseStatus);

export default router;