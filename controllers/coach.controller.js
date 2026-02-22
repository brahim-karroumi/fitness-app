import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Coach from "../model/coachShema.js";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function register(req, res) {
    try {
        const { name, email, password } = req.body;

        //* Validate input
        if (!name || !email) {
            return res.status(400).json({ message: "Name and email are required" });
        }

        if (!password) {
            return res.status(400).json({ message: "Password is required" });
        }

        // * Check if email already exists
        const existingCoach = await Coach.findOne({ email });
        if (existingCoach) {
            return res.status(409).json({ message: "Email already registered" });
        }

        // ?Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        //? Create new coach (Coach.create already saves, no need for .save())
        const newCoach = await Coach.create({
            name,
            email,
            password: hashedPassword
        });

        //? Return response without sensitive data
        return res.status(201).json({
            message: "Coach registered successfully",
            coach: {
                id: newCoach._id,
                name: newCoach.name,
                email: newCoach.email
            }
        });
    } catch (error) {
        console.error("Registration error:", error);

        //! Handle specific MongoDB errors
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: "Validation error",
                details: error.message
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({ message: "Email already registered" });
        }

        return res.status(500).json({
            message: "Internal server error",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}



async function login(req, res) {
    try {
        const { email, password } = req.body;

        //* Validate input
        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        //? Find coach by email
        const coach = await Coach.findOne({ email });
        if (!coach) {
            //? Use generic message for security (don't reveal if email exists)
            return res.status(401).json({ message: "Invalid email or password" });
        }

        //* Verify password
        const isPasswordValid = await bcrypt.compare(password, coach.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        // * Check if SECRET_KEY exists
        const secretKey = process.env.SECRET_KEY;
        if (!secretKey) {
            console.error("SECRET_KEY is not defined in environment variables");
            return res.status(500).json({ message: "Server configuration error" });
        }

        // ?Generate JWT token
        const token = jwt.sign(
            {
                id: coach._id,
                email: coach.email
            },
            secretKey,
            { expiresIn: "1h" }
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 3600000
        });

        return res.status(200).json({
            message: "Login successful",
            coach: {
                id: coach._id,
                name: coach.name,
                email: coach.email
            }
        });
    } catch (error) {
        console.error("Login error:", error);

        //! Handle JWT errors
        if (error.name === 'JsonWebTokenError') {
            return res.status(500).json({ message: "Token generation failed" });
        }

        return res.status(500).json({
            message: "Internal server error",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}
async function logout(req, res) {
    try {
        res.clearCookie('token');
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.error("Logout error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}

async function googleAuth(req, res) {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({ message: "No token provided" });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        
        let coach = await Coach.findOne({ email: payload.email });
        
        if (!coach) {
            coach = await Coach.create({
                googleId: payload.sub,
                name: payload.name,
                email: payload.email,
            });
        } else if (!coach.googleId) {
            coach.googleId = payload.sub;
            await coach.save();
        }

        const authToken = jwt.sign(
            { 
                id: coach._id,
                email: coach.email 
            },
            process.env.SECRET_KEY,
            { expiresIn: '1h' }
        );

        res.cookie('token', authToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 3600000
        });

        return res.status(200).json({ 
            message: "Login successful",
            coach: {
                id: coach._id,
                name: coach.name,
                email: coach.email
            }
        });
    } catch (error) {
        console.error("Error verifying Google token:", error);
        return res.status(401).json({ 
            message: "Invalid Google token",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}
export { register, login, logout, googleAuth };