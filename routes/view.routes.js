import { Router } from "express";
import isAuthenticated from "../middleware/auth.js";

const router = Router();

router.get("/", (req, res) => {
    res.redirect("/login");
});

router.get("/register", (req, res) => {
    res.render("register");
});

router.get("/login", (req, res) => {
    res.render("login", { googleClientId: process.env.GOOGLE_CLIENT_ID || '' });
});

router.get("/dashboard", isAuthenticated, (req, res) => {
    res.render("dashboard");
});

router.get("/create-recipe", isAuthenticated, (req, res) => {
    res.render("create-recepet");
});

router.get("/shared-input", isAuthenticated, (req, res) => {
    res.render("input");
});

export default router;
