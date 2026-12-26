import { Router } from 'express';
import {
  listLessons,
  getLessonById,
  createLesson,
  rescheduleLesson,
  updateLessonStatus,
  getInstructorLearners,
} from './lessons.controller.js';
import { protect, authorizeRoles } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(protect);

// Instructor: see assigned learners (must be before /:id)
router.get('/my-learners', authorizeRoles('Instructor'), getInstructorLearners);

// All logged-in roles can list/view (controller scopes data by role)
router.get('/', authorizeRoles('Admin', 'Staff', 'Instructor', 'Learner'), listLessons);
router.get('/:id', authorizeRoles('Admin', 'Staff', 'Instructor', 'Learner'), getLessonById);

// Admin & Staff schedule and reschedule lessons
router.post('/', authorizeRoles('Admin', 'Staff'), createLesson);
router.put('/:id', authorizeRoles('Admin', 'Staff'), rescheduleLesson);

// Admin, Staff, and assigned Instructor can update status/notes
router.patch('/:id/status', authorizeRoles('Admin', 'Staff', 'Instructor'), updateLessonStatus);

export default router;