import User from "../models/User.js";

import bcrypt from "bcrypt";

import jwt from "jsonwebtoken";

import PasswordResetToken from "../models/PasswordResetToken.js";

import sendEmail from "../utils/sendEmail.js";

import { randomInt, randomBytes, createHash } from "node:crypto";

// Generate a secure 6-digit OTP
const generateOTP = () => {
        return randomInt(100000, 1000000).toString();
};

// Hash OTP before saving it in MongoDB
const hashOTP = (otp) => {
        return createHash("sha256")
                .update(otp)
                .digest("hex");
};

export const registerUser = async (req, res) => {
        try {
                const { fullName, email, password, confirmPassword } = req.body;

                if (
                        typeof fullName !== "string" ||
                        typeof email !== "string" ||
                        typeof password !== "string" ||
                        typeof confirmPassword !== "string" ||
                        !fullName.trim() ||
                        !email.trim() ||
                        !password ||
                        !confirmPassword
                ) {
                        return res.status(400).json({
                                success: false,
                                message: "All fields are required"
                        });
                }

                const cleanName = fullName.trim();
                const cleanEmail = email.trim().toLowerCase();

                if (cleanName.length < 3 || cleanName.length > 20) {
                        return res.status(400).json({
                                success: false,
                                message: "Full name must be between 3 to 20 characters"
                        });
                }

                // by chat gpt for basic email format
                const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                if (!emailPattern.test(cleanEmail)) {
                        return res.status(400).json({
                                success: false,
                                message: "Please enter a valid email address"
                        });
                }

                if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
                        return res.status(400).json({
                                success: false,
                                message: "Password must be at least 8 characters and at most 72 UTF-8 bytes"
                        });
                }

                if (password !== confirmPassword) {
                        return res.status(400).json({
                                success: false,
                                message: "Password and Confirm password does not match"
                        });
                }

                const existingUser = await User.findOne({
                        email: cleanEmail
                });

                if (existingUser) {
                        return res.status(409).json({
                                success: false,
                                message: "An account with this email already exists"
                        });
                }

                const hashedPassword = await bcrypt.hash(password, 10);

                const newUser = await User.create({
                        fullName: cleanName,
                        email: cleanEmail,
                        password: hashedPassword
                });

                return res.status(201).json({
                        success: true,
                        message: "Account Created Successfully",
                });

        } catch (error) {
                if (error.code === 11000) {
                        return res.status(409).json({
                                success: false,
                                message: "An account with this email already exists"
                        });
                }

                console.error("Registration error:", error);

                return res.status(500).json({
                        success: false,
                        message: "Internal server error"
                });
        }
}


export const loginUser = async (req, res) => {
        try {
                const { email, password } = req.body;

                if (
                        typeof email !== "string" ||
                        typeof password !== "string" ||
                        !email.trim() ||
                        !password
                ) {
                        return res.status(400).json({
                                success: false,
                                message: "Email and Password are required"
                        });
                }

                const cleanEmail = email.trim().toLowerCase();

                const user = await User.findOne({
                        email: cleanEmail,
                }).select("+password");

                if (!registerUser || !(await bcrypt.compare(password, user.password))) {
                        return res.status(400).json({
                                success: false,
                                message: "Invalid Credientials"
                        })
                }

                const token = jwt.sign(
                        { id: user._id },
                        process.env.JWT_SECRET,
                        { expiresIn: "2h" }
                );

                return res.status(201).json({
                        success: true,
                        message: "Login Successfully",
                        token,
                        user: {
                                id: user._id,
                                fullName: user.fullName,
                                email: user.email
                        }
                });

        } catch (error) {
                console.error("Login error:", error);
                res.status(500).json({
                        success: false,
                        message: error.message
                });
        }
}


// GET LOGGED-IN USER DETAILS
export const getMyProfile = async (req, res) => {
        try {

                // Get the logged-in user's ID from the JWT token
                const user = await User.findById(req.user.id)
                        .select("fullName email");

                // Check whether user exists
                if (!user) {
                        return res.status(404).json({
                                success: false,
                                message: "User not found"
                        });
                }

                // Send user details to frontend
                return res.status(200).json({
                        success: true,
                        user: {
                                fullName: user.fullName,
                                email: user.email
                        }
                });

        } catch (error) {

                console.log("Get Profile Error:", error);

                return res.status(500).json({
                        success: false,
                        message: "Internal server error"
                });

        }
};

// Send OTP to user's registered email
export const forgotPassword = async (req, res) => {

        try {

                const { email } = req.body;

                // Check email
                if (!email) {
                        return res.status(400).json({
                                message: "Email is required"
                        });
                }

                // Find user in database
                const user = await User.findOne({
                        email: email.toLowerCase().trim()
                });

                // Don't reveal whether an email is registered
                if (!user) {
                        return res.status(200).json({
                                message: "If the account exists, an OTP will be sent."
                        });
                }

                // Generate OTP
                const otp = generateOTP();

                // Hash OTP
                const otpHash = hashOTP(otp);

                // Set OTP expiry (5 minutes)
                const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

                // Remove any previous reset request
                await PasswordResetToken.deleteOne({
                        userId: user._id
                });

                // Save OTP information
                await PasswordResetToken.create({
                        userId: user._id,
                        otpHash,
                        otpExpiresAt,
                        attempts: 0,
                        verified: false,
                        expiresAt: new Date(Date.now() + 15 * 60 * 1000)
                });

                // Send OTP email
                await sendEmail(
                        user.email,
                        "EncryptX - Password Reset OTP",
                        `
                <h2>EncryptX Password Reset</h2>
                <p>Your password reset OTP is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not request this, ignore this email.</p>
            `
                );

                return res.status(200).json({
                        message: "If the account exists, an OTP will be sent."
                });

        } catch (error) {

                console.error("Forgot Password Error:", error);

                return res.status(500).json({
                        message: "Unable to process your request"
                });

        }
};


export const verifyOTP = async (req, res) => {

        try {

                const { email, otp } = req.body;

                // Check required fields
                if (!email || !otp) {
                        return res.status(400).json({
                                message: "Email and OTP are required"
                        });
                }

                // Check OTP format
                if (!/^\d{6}$/.test(otp)) {
                        return res.status(400).json({
                                message: "Please enter a valid 6-digit OTP"
                        });
                }

                // Find user
                const user = await User.findOne({
                        email: email.toLowerCase().trim()
                });

                if (!user) {
                        return res.status(400).json({
                                message: "Invalid or expired OTP"
                        });
                }

                // Find OTP record
                const resetRecord = await PasswordResetToken.findOne({
                        userId: user._id
                });

                if (!resetRecord) {
                        return res.status(400).json({
                                message: "OTP not found. Please request a new OTP."
                        });
                }

                // Check whether OTP was already used
                if (resetRecord.verified) {
                        return res.status(400).json({
                                message: "OTP has already been verified"
                        });
                }

                // Check OTP expiry
                if (resetRecord.otpExpiresAt < new Date()) {
                        await PasswordResetToken.deleteOne({
                                _id: resetRecord._id
                        });

                        return res.status(400).json({
                                message: "OTP has expired. Please request a new one."
                        });
                }

                // Maximum 5 incorrect attempts
                if (resetRecord.attempts >= 5) {
                        await PasswordResetToken.deleteOne({
                                _id: resetRecord._id
                        });

                        return res.status(400).json({
                                message: "Too many incorrect attempts. Request a new OTP."
                        });
                }

                // Hash entered OTP
                const enteredOTPHash = hashOTP(otp);

                // Compare entered OTP with stored hash
                if (enteredOTPHash !== resetRecord.otpHash) {

                        resetRecord.attempts += 1;

                        // Delete after fifth incorrect attempt
                        if (resetRecord.attempts >= 5) {
                                await resetRecord.deleteOne();

                                return res.status(400).json({
                                        message: "Too many incorrect attempts. Request a new OTP."
                                });
                        }

                        await resetRecord.save();

                        return res.status(400).json({
                                message: "Incorrect OTP",
                                attemptsLeft: 5 - resetRecord.attempts
                        });
                }

                // Generate a secure temporary reset token
                const resetToken = randomBytes(32).toString("hex");

                // Store only the hash of the reset token
                resetRecord.resetTokenHash = 
                        createHash("sha256")
                        .update(resetToken)
                        .digest("hex");

                // Reset token expires in 10 minutes
                resetRecord.resetTokenExpiresAt =
                        new Date(Date.now() + 10 * 60 * 1000);

                // Mark OTP as verified
                resetRecord.verified = true;

                // Save changes
                await resetRecord.save();

                return res.status(200).json({
                        message: "OTP verified successfully",
                        resetToken
                });

        } catch (error) {

                console.error("OTP Verification Error:", error);

                return res.status(500).json({
                        message: "Unable to verify OTP"
                });

        }
};


export const resetPassword = async (req, res) => {

        try {

                const { resetToken, newPassword, confirmPassword } = req.body;

                // Check required fields
                if (!resetToken || !newPassword || !confirmPassword) {
                        return res.status(400).json({
                                message: "All fields are required"
                        });
                }

                // Check whether passwords match
                if (newPassword !== confirmPassword) {
                        return res.status(400).json({
                                message: "Passwords do not match"
                        });
                }

                // Password validation
                const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

                if (!passwordRegex.test(newPassword)) {
                        return res.status(400).json({
                                message: "Password must contain at least 8 characters, one uppercase letter and one number"
                        });
                }

                // Hash the received reset token
                const resetTokenHash = 
                        createHash("sha256")
                        .update(resetToken)
                        .digest("hex");

                // Find matching reset record
                const resetRecord = await PasswordResetToken.findOne({
                        resetTokenHash,
                        verified: true,
                        resetTokenExpiresAt: { $gt: new Date() }
                });

                if (!resetRecord) {
                        return res.status(400).json({
                                message: "Invalid or expired reset session. Please start again."
                        });
                }

                // Hash new password
                const hashedPassword = await bcrypt.hash(newPassword, 10);

                // Update user's password
                // Find user
                const user = await User.findById(resetRecord.userId)
                        .select("+password");

                if (!user) {
                        return res.status(404).json({
                                message: "User not found"
                        });
                }

                // Update password
                user.password = hashedPassword;

                // Save updated password
                await user.save();

                if (!user) {
                        return res.status(404).json({
                                message: "User not found"
                        });
                }

                // Delete reset record after successful password change
                await PasswordResetToken.deleteOne({
                        _id: resetRecord._id
                });

                return res.status(200).json({
                        message: "Password changed successfully"
                });

        } catch (error) {

                console.error("Reset Password Error:", error);

                return res.status(500).json({
                        message: "Unable to reset password"
                });

        }
};
