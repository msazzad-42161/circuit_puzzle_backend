import { Schema, model, Document } from "mongoose";

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  solvedPuzzles: string[];
  totalAttempts: number;
  score: number;
  hintsUsed: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    solvedPuzzles: [
      {
        type: String,
        ref: "Puzzle",
      },
    ],
    totalAttempts: {
      type: Number,
      default: 0,
    },
    score: {
      type: Number,
      default: 0,
    },
    hintsUsed: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ score: -1 });
userSchema.index({ email: 1 });

export const User = model<IUser>("User", userSchema);
