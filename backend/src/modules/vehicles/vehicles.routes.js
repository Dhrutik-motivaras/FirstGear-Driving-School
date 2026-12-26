import { Router } from 'express';
import {
  listVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  updateVehicleStatus,
} from './vehicles.controller.js';
import { protect, authorizeRoles } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(protect);

// Admin, Staff, and Instructors can view fleet
router.get('/', authorizeRoles('Admin', 'Staff', 'Instructor'), listVehicles);
router.get('/:id', authorizeRoles('Admin', 'Staff', 'Instructor'), getVehicleById);

// Admin only: create & edit
router.post('/', authorizeRoles('Admin'), createVehicle);
router.put('/:id', authorizeRoles('Admin'), updateVehicle);

// Admin & Staff: toggle status / maintenance
router.patch('/:id/status', authorizeRoles('Admin', 'Staff'), updateVehicleStatus);

export default router;