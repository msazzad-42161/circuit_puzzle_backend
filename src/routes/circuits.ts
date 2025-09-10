import { Router } from "express";
import { authenticateToken } from "../middleware/auth";
import { upload } from "../middleware/upload";
import { hintLimiter } from "../middleware/rateLimiter";
import {
  getPuzzles,
  uploadCircuit,
  getHint,
} from "../controllers/circuitController";

const router = Router();

router.get("/puzzles", authenticateToken, getPuzzles);
router.post(
  "/upload",
  authenticateToken,
  upload.single("circuitFile"),
  uploadCircuit
);
router.post("/hint", authenticateToken, hintLimiter, getHint);

export default router;
