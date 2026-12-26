import { Router } from 'express';
import {
  createStaffOrInstructor,
  createWalkInLearner,
  listUsers,
  updateUserStatus,
  getDashboardStats,
  updateUser,
} from './users.controller.js';
import { protect, authorizeRoles } from '../../middlewares/auth.middleware.js';

const router = Router();

// All routes below require authentication
router.use(protect);

router.post('/staff-instructor', authorizeRoles('Admin'), createStaffOrInstructor);
router.post('/learners', authorizeRoles('Admin', 'Staff'), createWalkInLearner);
router.get('/', authorizeRoles('Admin', 'Staff'), listUsers);
router.patch('/:id/status', authorizeRoles('Admin'), updateUserStatus);

router.get('/dashboard-stats', getDashboardStats);
router.put('/:id', updateUser);

export default router;