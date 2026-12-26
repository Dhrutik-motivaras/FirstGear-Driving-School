import { Router } from 'express';
import {
  listLessons,
  getLessonById,
  createLesson,
  updateLessonStatus,
} from './lessons.controller.js';
import { protect, authorizeRoles } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(protect);

// All logged-in roles can list/view (controller scopes data by role)
router.get('/', authorizeRoles('Admin', 'Staff', 'Instructor', 'Learner'), listLessons);
router.get('/:id', authorizeRoles('Admin', 'Staff', 'Instructor', 'Learner'), getLessonById);

// Admin & Staff schedule lessons
router.post('/', authorizeRoles('Admin', 'Staff'), createLesson);

// Admin, Staff, and assigned Instructor can update status/notes
router.patch('/:id/status', authorizeRoles('Admin', 'Staff', 'Instructor'), updateLessonStatus);

export default router;