import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from 'url';
import cookieParser from "cookie-parser";
import coachRoutes from "./routes/coach.routes.js";
import connectDB from "./config/db.js";
import recepetRoutes from "./routes/recepet.routes.js";
import viewRoutes from "./routes/view.routes.js";
import http from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const geeks = express();

const server = http.createServer(geeks)
const io = new Server(server);

// Socket.IO authentication middleware
io.use((socket, next) => {
    try {
        const cookies = socket.handshake.headers.cookie;
        
        if (!cookies) {
            return next(new Error('Authentication error: No cookies found'));
        }

        // Parse cookies manually
        const cookieObj = {};
        cookies.split(';').forEach(cookie => {
            const [key, value] = cookie.trim().split('=');
            cookieObj[key] = value;
        });

        const token = cookieObj.token;

        if (!token) {
            return next(new Error('Authentication error: No token provided'));
        }

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.SECRET_KEY);
        
        if (!decoded) {
            return next(new Error('Authentication error: Invalid token'));
        }

        // Attach user info to socket
        socket.userId = decoded.id;
        socket.userEmail = decoded.email;
        
        next();
    } catch (error) {
        console.error('Socket authentication error:', error);
        return next(new Error('Authentication error: ' + error.message));
    }
});

io.on('connection', (socket) => {
    console.log('Authenticated user connected:', socket.userEmail, socket.id);

    // Join a room (you can pass room ID from client)
    socket.on('join-room', (roomId) => {
        socket.join(roomId);
        console.log(`User ${socket.userEmail} joined room: ${roomId}`);
        
        // Notify others in the room
        socket.to(roomId).emit('user-joined', {
            userId: socket.userId,
            userEmail: socket.userEmail
        });
    });

    // Listen for 'text-update' from one client
    socket.on('text-update', (data) => {
        const { roomId, text } = data;
        
        // Broadcast to everyone in the room EXCEPT the sender
        socket.to(roomId).emit('show-update', text);
    });

    // Leave room
    socket.on('leave-room', (roomId) => {
        socket.leave(roomId);
        console.log(`User ${socket.userEmail} left room: ${roomId}`);
        
        socket.to(roomId).emit('user-left', {
            userId: socket.userId,
            userEmail: socket.userEmail
        });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.userEmail);
    });
});

geeks.set('view engine', 'ejs');
geeks.set('views', path.join(__dirname, 'view'));

geeks.use(express.json());
geeks.use(express.urlencoded({ extended: true }));
geeks.use(cookieParser());

connectDB();
geeks.use("/", viewRoutes);
geeks.use("/api/coach", coachRoutes);
geeks.use("/api/recepet", recepetRoutes);

const startPort = parseInt(process.env.PORT) || 3001;
const maxPortAttempts = 3;

const startServer = (port, attempts = 0) => {
    if (attempts >= maxPortAttempts) {
        console.error(`Failed to start server: All ${maxPortAttempts} port attempts failed (${startPort} to ${startPort + maxPortAttempts - 1})`);
        process.exit(1);
    }

    server.listen(port)
        .on('listening', () => {
            console.log(`Server is running on port ${port}`);
            if (attempts > 0) {
                console.log(`Note: Original port ${startPort} was in use, using port ${port} instead`);
            }
        })
        .on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.log(`Port ${port} is already in use, trying port ${port + 1}...`);
                server.close();
                startServer(port + 1, attempts + 1);
            } else {
                console.error('Server error:', err);
                process.exit(1);
            }
        });
};

startServer(startPort);