import { Schema, model, Document } from "mongoose";

export interface IProgress extends Document {
  userId: string;
  puzzleId: string;
  status: "unsolved" | "attempted" | "solved";
  attempts: number;
  lastAttempt: Date;
  solvedAt?: Date;
  hintsUsed: number;
}

const progressSchema = new Schema<IProgress>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    puzzleId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["unsolved", "attempted", "solved"],
      default: "unsolved",
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastAttempt: {
      type: Date,
      default: Date.now,
    },
    solvedAt: Date,
    hintsUsed: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

progressSchema.index({ userId: 1, puzzleId: 1 }, { unique: true });

export const Progress = model<IProgress>("Progress", progressSchema);
