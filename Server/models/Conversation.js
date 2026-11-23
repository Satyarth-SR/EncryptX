import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
    {
        // First user in the conversation
        user1: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Second user in the conversation
        user2: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate conversations between the same two users
conversationSchema.index(
    { user1: 1, user2: 1 },
    { unique: true }
);

const Conversation = mongoose.model(
    "Conversation",
    conversationSchema
);

export default Conversation;