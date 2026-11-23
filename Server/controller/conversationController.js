import mongoose from "mongoose";

import Conversation from "../models/Conversation.js";
import Contact from "../models/Contact.js";


// CREATE OR GET CONVERSATION
export const createConversation = async (req, res) => {

    try {

        // Get logged-in user's ID from JWT
        const userId = req.user.id;

        // Get friend's ID from frontend
        const friendId = req.body.friendId;

        // Check whether friend ID is provided
        if (!friendId) {
            return res.status(400).json({
                success: false,
                message: "Friend ID is required"
            });
        }

        // Check whether friend ID is a valid MongoDB ID
        if (!mongoose.Types.ObjectId.isValid(friendId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid friend ID"
            });
        }

        // Prevent users from creating a conversation with themselves
        if (userId === friendId) {
            return res.status(400).json({
                success: false,
                message: "You cannot create a conversation with yourself"
            });
        }

        // Check whether this user is actually your friend
        const friendship = await Contact.findOne({
            user: userId,
            contact: friendId
        });

        if (!friendship) {
            return res.status(403).json({
                success: false,
                message: "You can only chat with your friends"
            });
        }

        // Sort IDs so both users always get the same user1/user2 order
        const users = [userId, friendId].sort();

        // Check whether conversation already exists
        let conversation = await Conversation.findOne({
            user1: users[0],
            user2: users[1]
        });

        // Create conversation if it does not exist
        if (!conversation) {

            conversation = await Conversation.create({
                user1: users[0],
                user2: users[1]
            });

        }

        // Send conversation details
        return res.status(200).json({
            success: true,
            message: "Conversation retrieved successfully",
            conversation: conversation
        });

    } catch (error) {

        console.log("Create Conversation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

};