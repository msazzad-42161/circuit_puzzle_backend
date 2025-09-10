import { Router } from "express";
import { authenticateToken } from "../middleware/auth";
import {
  getLeaderboard,
  getUserProgress,
} from "../controllers/leaderboardController";

const router = Router();

router.get("/", getLeaderboard); // Public endpoint
router.get("/progress", authenticateToken, getUserProgress);

export default router;
