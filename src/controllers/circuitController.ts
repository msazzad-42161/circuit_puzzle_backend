import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import fs from "fs/promises";
import { CircuitSchema } from "../types/circuit";
import { CircuitValidator } from "../services/circuitValidator";
import { AIService } from "../services/aiService";
import { Puzzle } from "../models/Puzzle";
import { Progress } from "../models/Progress";
import { User } from "../models/User";
import { Hint } from "../models/Hint";

const aiService = new AIService();

export const getPuzzles = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const puzzles = await Puzzle.find(
      {},
      {
        id: 1,
        title: 1,
        description: 1,
        difficulty: 1,
        points: 1,
        maxComponents: 1,
        requiredComponents: 1,
      }
    );

    res.json({
      puzzles: puzzles.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        difficulty: p.difficulty,
        points: p.points,
        maxComponents: p.maxComponents,
        requiredComponents: p.requiredComponents,
      })),
    });
  } catch (error) {
    console.error("Get puzzles error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const uploadCircuit = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No circuit file uploaded" });
      return;
    }

    const { puzzleId } = req.body;
    if (!puzzleId) {
      res.status(400).json({ error: "Puzzle ID is required" });
      return;
    }

    // Read and parse JSON file
    const fileContent = await fs.readFile(req.file.path, "utf-8");
    let circuitData;

    try {
      circuitData = JSON.parse(fileContent);
    } catch (parseError) {
      res.status(400).json({ error: "Invalid JSON format" });
      return;
    }

    // Add puzzleId to circuit data
    circuitData.puzzleId = puzzleId;

    // Validate circuit structure
    const validationResult = CircuitSchema.safeParse(circuitData);
    if (!validationResult.success) {
      res.status(400).json({
        error: "Invalid circuit format",
        details: validationResult.error.errors,
      });
      return;
    }

    // Validate circuit logic
    const validator = new CircuitValidator(validationResult.data);
    const result = await validator.validate();

    // Update user progress
    await Progress.findOneAndUpdate(
      { userId: req.user!._id, puzzleId },
      {
        $inc: { attempts: 1 },
        $set: {
          lastAttempt: new Date(),
          status: result.valid ? "solved" : "attempted",
          ...(result.valid && { solvedAt: new Date() }),
        },
      },
      { upsert: true }
    );

    // Update user stats
    await User.findByIdAndUpdate(req.user!._id, {
      $inc: { totalAttempts: 1 },
    });

    if (result.valid) {
      // Award points and update solved puzzles
      const puzzle = await Puzzle.findOne({ id: puzzleId });
      const points = puzzle?.points || 10;

      await User.findByIdAndUpdate(req.user!._id, {
        $addToSet: { solvedPuzzles: puzzleId },
        $inc: { score: points },
      });
    }

    // Clean up uploaded file
    await fs.unlink(req.file.path).catch(() => {}); // Ignore errors

    res.json(result);
  } catch (error) {
    console.error("Upload circuit error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getHint = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { puzzleId, circuitJson } = req.body;

    if (!puzzleId) {
      res.status(400).json({ error: "Puzzle ID is required" });
      return;
    }

    // Check hint limit per user per puzzle (max 3 hints per puzzle)
    const hintsUsed = await Hint.countDocuments({
      userId: req.user!._id,
      puzzleId,
    });

    if (hintsUsed >= 3) {
      res.status(429).json({ error: "Maximum hints reached for this puzzle" });
      return;
    }

    let errors: string[] = [];

    if (circuitJson) {
      // Validate provided circuit
      const validationResult = CircuitSchema.safeParse({
        ...circuitJson,
        puzzleId,
      });
      if (validationResult.success) {
        const validator = new CircuitValidator(validationResult.data);
        const result = await validator.validate();
        errors = result.errors;
      } else {
        errors = ["Invalid circuit format"];
      }
    } else {
      // Generic hint for puzzle
      errors = ["Need help getting started"];
    }

    // Generate AI hint
    const hintText = await aiService.generateHint(puzzleId, errors);

    // Save hint usage
    const hint = new Hint({
      userId: req.user!._id,
      puzzleId,
      hintText,
    });
    await hint.save();

    // Update user hint count
    await User.findByIdAndUpdate(req.user!._id, {
      $inc: { hintsUsed: 1 },
    });

    res.json({
      hint: hintText,
      hintsRemaining: 2 - hintsUsed,
    });
  } catch (error) {
    console.error("Get hint error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
