
import mongoose from "mongoose";

// Create schema for password reset OTP
const passwordResetTokenSchema = new mongoose.Schema({

    // User whose password is being reset
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        unique: true
    },

    // Hashed OTP (never store the actual OTP)
    otpHash: {
        type: String,
        required: true
    },

    // OTP expiration time
    otpExpiresAt: {
        type: Date,
        required: true
    },

    // Number of incorrect OTP attempts
    attempts: {
        type: Number,
        default: 0
    },

    // Whether OTP has been verified
    verified: {
        type: Boolean,
        default: false
    },

    // Temporary reset token after OTP verification
    resetTokenHash: {
        type: String,
        default: null
    },

    // Reset token expiration time
    resetTokenExpiresAt: {
        type: Date,
        default: null
    },

    // MongoDB automatically deletes expired records
    expiresAt: {
        type: Date,
        required: true
    }

}, { timestamps: true });

// Automatically delete expired documents
passwordResetTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

// Export model
const PasswordResetToken =
    mongoose.models.PasswordResetToken ||
    mongoose.model("PasswordResetToken", passwordResetTokenSchema);

export default PasswordResetToken;
