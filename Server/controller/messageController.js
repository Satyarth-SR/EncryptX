import mongoose from "mongoose";

import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";


// GET ALL MESSAGES OF A CONVERSATION
export const getMessages = async (req, res) => {

    try {

        // Get logged-in user's ID
        const userId = req.user.id;

        // Get conversation ID from URL
        const conversationId = req.params.conversationId;

        // Validate conversation ID
        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }

        // Find conversation
        const conversation = await Conversation.findOne({
            _id: conversationId,

            // Make sure logged-in user belongs to this conversation
            $or: [
                { user1: userId },
                { user2: userId }
            ]
        });

        // Check whether conversation exists
        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        // Get all messages of this conversation
        const messages = await Message.find({
            conversation: conversationId
        })
            .populate("sender", "fullName")
            .populate("receiver", "fullName")
            .sort({ createdAt: 1 });

        // Send messages
        return res.status(200).json({
            success: true,
            messages: messages
        });

    }
    catch (error) {

        console.log("Get Messages Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

};

// SEND MESSAGE
export const sendMessage = async (req, res) => {

    try {

        // Get logged-in user's ID
        const userId = req.user.id;

        // Get conversation ID from URL
        const conversationId = req.params.conversationId;

        // Get message text from frontend
        const { text } = req.body;

        // Check whether message is empty
        if (!text || text.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Message cannot be empty"
            });
        }

        // Validate conversation ID
        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }

        // Find conversation and verify logged-in user belongs to it
        const conversation = await Conversation.findOne({
            _id: conversationId,
            $or: [
                { user1: userId },
                { user2: userId }
            ]
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        // Find the receiver
        const receiverId = conversation.user1.toString() === userId
            ? conversation.user2
            : conversation.user1;

        // Save message in MongoDB
        const message = await Message.create({
            conversation: conversationId,
            sender: userId,
            receiver: receiverId,
            text: text.trim()
        });

        // Get sender and receiver details
        const savedMessage = await Message.findById(message._id)
            .populate("sender", "fullName")
            .populate("receiver", "fullName");

        // Get Socket.IO instance
        const io = req.app.get("io");

        // Send message to receiver
        io.to(receiverId.toString()).emit("receiveMessage", savedMessage);

        // Send response
        return res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: savedMessage
        });

    }
    catch (error) {

        console.log("Send Message Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

};