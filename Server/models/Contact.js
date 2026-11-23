
import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
    {
        // ID of the user who adds the friend
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // ID of the user being added as a friend
        contact: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);


// Prevent the same user from adding the same friend twice
contactSchema.index(
    { user: 1, contact: 1 },
    { unique: true }
);


// Create Contact model
const Contact = mongoose.model("Contact", contactSchema);

export default Contact;
