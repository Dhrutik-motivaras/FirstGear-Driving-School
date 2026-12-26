import { Router } from 'express';
import {
    registerLearner,
    verifyOtp,
    resendOtp,
    login,
    getMe,
    changePassword,
    forgotPassword,
  resetPassword,
} from './auth.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';

const router = Router();
router.post('/register', registerLearner);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', resendOtp);
router.post('/login', login);
router.get('/me', protect, getMe);

router.patch('/change-password', protect, changePassword);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);


export default router;