import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { User } from "../models/User";
import { Progress } from "../models/Progress";

export const getLeaderboard = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
    const userId = (req as AuthRequest).user?._id;

    // Get top users
    const topUsers = await User.find(
      {},
      {
        username: 1,
        score: 1,
        solvedPuzzles: 1,
      }
    )
      .sort({ score: -1, solvedPuzzles: -1 })
      .limit(limit);

    const leaderboard = topUsers.map((user, index) => ({
      rank: index + 1,
      username: user.username,
      score: user.score,
      solved: user.solvedPuzzles.length,
    }));

    let userRank = null;
    if (userId) {
      // Find current user's rank if not in top list
      const userInTop = leaderboard.find(
        (entry) =>
          topUsers.find((u) => u._id.equals(userId))?.username ===
          entry.username
      );

      if (!userInTop) {
        const usersAbove = await User.countDocuments({
          $or: [
            { score: { $gt: (req as AuthRequest).user!.score } },
            {
              score: (req as AuthRequest).user!.score,
              solvedPuzzles: {
                $size: { $gt: (req as AuthRequest).user!.solvedPuzzles.length },
              },
            },
          ],
        });

        userRank = {
          rank: usersAbove + 1,
          username: (req as AuthRequest).user!.username,
          score: (req as AuthRequest).user!.score,
          solved: (req as AuthRequest).user!.solvedPuzzles.length,
        };
      }
    }

    res.json({
      leaderboard,
      ...(userRank && { currentUser: userRank }),
    });
  } catch (error) {
    console.error("Get leaderboard error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getUserProgress = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!._id;

    // Get user progress for all puzzles
    const allPuzzles = await Puzzle.find({}, { id: 1, title: 1 });
    const userProgress = await Progress.find({ userId });

    const progressMap = new Map();
    userProgress.forEach((p) => {
      progressMap.set(p.puzzleId, p);
    });

    const puzzles = allPuzzles.map((puzzle) => {
      const progress = progressMap.get(puzzle.id);
      return {
        id: puzzle.id,
        title: puzzle.title,
        status: progress?.status || "unsolved",
        attempts: progress?.attempts || 0,
        hintsUsed: progress?.hintsUsed || 0,
      };
    });

    const totalAttempts = userProgress.reduce((sum, p) => sum + p.attempts, 0);
    const solvedCount = userProgress.filter(
      (p) => p.status === "solved"
    ).length;

    res.json({
      solved: solvedCount,
      attempts: totalAttempts,
      puzzles,
    });
  } catch (error) {
    console.error("Get user progress error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
