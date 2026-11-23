import express from "express";

import { getMessages,sendMessage } from "../controller/messageController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Get messages of a conversation
router.get("/:conversationId", authMiddleware, getMessages);

// Send message
router.post("/:conversationId", authMiddleware, sendMessage);

export default router;