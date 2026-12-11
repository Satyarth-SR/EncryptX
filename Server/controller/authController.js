import User from "../models/User.js";

import bcrypt from "bcrypt";

import jwt from "jsonwebtoken";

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

