
import express from "express";

import {
    addContact,
    getContacts,
    removeContact,
    searchUsers
} from "../controller/contactController.js";

import authMiddleware from "../middleware/authMiddleware.js";


const router = express.Router();


// Add friend
router.post("/add", authMiddleware, addContact);


// Get all friends
router.get("/", authMiddleware, getContacts);

// Search friend
router.get("/search", authMiddleware, searchUsers);

// Remove friend
router.delete("/:id", authMiddleware, removeContact);


export default router;
