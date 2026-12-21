import http from "http";
import { Server } from "socket.io";
import express from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { connectDB } from './database/db.js';
import cors from "cors";

const app = express();

// Create HTTP server using Express
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
    cors: {
        origin: [
            "http://127.0.0.1:5500",
            "https://encryptx-ynm4.netlify.app"
        ],
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Make Socket.IO available to Express controllers
app.set("io", io);

// Listen for Socket.IO connections
// Socket.IO authentication middleware
io.use((socket, next) => {

    // Get token sent by frontend
    const token = socket.handshake.auth.token;

    // Check whether token exists
    if (!token) {
        return next(new Error("Authentication required"));
    }

    try {

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Store logged-in user's ID
        socket.userId = decoded.id;

        next();

    } catch (error) {

        next(new Error("Invalid or expired token"));

    }

});

// Handle authenticated connections
io.on("connection", (socket) => {

    console.log("Authenticated user connected:", socket.userId);

    // Join user's personal room
    socket.join(socket.userId.toString());

    console.log("User joined personal room:", socket.userId);

    // Handle disconnection
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.userId);
    });

});


dotenv.config();

connectDB();

// connected frontend with backend
app.use(cors({
    origin: [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://encryptx-ynm4.netlify.app",
    "https://satyarth-sr.github.io" 
    ],
     methods: ["GET", "POST", "DELETE"],
    credentials: true
}));

app.use(express.json());
app.use("/api",authRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);

const PORT = process.env.PORT;

server.listen(PORT, () => {
    console.log("EncryptX server is running");
}); 

