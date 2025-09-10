import { Schema, model, Document } from "mongoose";

export interface IHint extends Document {
  userId: string;
  puzzleId: string;
  hintText: string;
  usedAt: Date;
}

const hintSchema = new Schema<IHint>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  puzzleId: {
    type: String,
    required: true,
  },
  hintText: {
    type: String,
    required: true,
  },
  usedAt: {
    type: Date,
    default: Date.now,
  },
});

hintSchema.index({ userId: 1, puzzleId: 1 });

export const Hint = model<IHint>("Hint", hintSchema);
