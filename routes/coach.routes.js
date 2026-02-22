import express from "express";
import { register, login, logout, googleAuth } from "../controllers/coach.controller.js";


const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/google-auth", googleAuth);

export default router;