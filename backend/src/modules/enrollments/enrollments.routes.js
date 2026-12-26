import { Router } from 'express';
import {
  listEnrollments,
  getEnrollmentById,
  createEnrollment,
  updateEnrollmentStatus,
} from './enrollments.controller.js';
import { protect, authorizeRoles } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(protect);

// Admin/Staff see all; Learners see only their own
router.get('/', authorizeRoles('Admin', 'Staff', 'Learner'), listEnrollments);
router.get('/:id', authorizeRoles('Admin', 'Staff', 'Learner'), getEnrollmentById);

// Apply for a course
router.post('/', authorizeRoles('Learner', 'Admin', 'Staff'), createEnrollment);

// Approve / Reject / Complete / Cancel
router.patch('/:id/status', authorizeRoles('Admin', 'Staff'), updateEnrollmentStatus);

export default router;