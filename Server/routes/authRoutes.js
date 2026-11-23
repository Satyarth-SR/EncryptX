import express from 'express';
import { registerUser, loginUser, getMyProfile, forgotPassword, verifyOTP, resetPassword } from '../controller/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();


router.post("/register",registerUser);

router.post("/login",loginUser);

router.get("/me", authMiddleware, getMyProfile);

router.post("/auth/forgot-password", forgotPassword);
router.post("/auth/verify-otp", verifyOTP);
router.post("/auth/reset-password", resetPassword);


export default router;