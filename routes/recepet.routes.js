import {Router} from "express";
import isAuthenticated from "../middleware/auth.js";
import { createRecepetion, getRecepetions, updateRecepetion, deleteRecepetion } from "../controllers/recepet.controller.js";
const router = Router();

router.post("/", isAuthenticated, createRecepetion);
router.get("/", isAuthenticated, getRecepetions);
router.put("/:id", isAuthenticated, updateRecepetion);
router.delete("/:id", isAuthenticated, deleteRecepetion);

export default router;