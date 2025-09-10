import { Schema, model, Document } from "mongoose";

export interface IPuzzle extends Document {
  id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  maxComponents: number;
  requiredComponents: string[];
  validationRules: {
    mustHaveLED: boolean;
    mustHaveBattery: boolean;
    mustHaveResistor: boolean;
    noShortCircuits: boolean;
    specificRules?: string[];
  };
  points: number;
  createdAt: Date;
}

const puzzleSchema = new Schema<IPuzzle>(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true,
    },
    maxComponents: {
      type: Number,
      default: 8,
    },
    requiredComponents: [String],
    validationRules: {
      mustHaveLED: { type: Boolean, default: false },
      mustHaveBattery: { type: Boolean, default: true },
      mustHaveResistor: { type: Boolean, default: false },
      noShortCircuits: { type: Boolean, default: true },
      specificRules: [String],
    },
    points: {
      type: Number,
      default: 10,
    },
  },
  {
    timestamps: true,
  }
);

export const Puzzle = model<IPuzzle>("Puzzle", puzzleSchema);
