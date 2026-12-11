import express from 'express';
import { registerUser, loginUser, getMyProfile } from '../controller/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();


router.post("/register",registerUser);

router.post("/login",loginUser);

router.get("/me", authMiddleware, getMyProfile);


export default router;