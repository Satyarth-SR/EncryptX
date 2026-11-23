import express from "express";

import { createConversation } from "../controller/conversationController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Create or get conversation
router.post("/", authMiddleware, createConversation);

export default router;