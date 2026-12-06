import mongoose from "mongoose";

const SeriesSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, default: "", maxlength: 5000 },
  genre: { type: String, default: "Drama", trim: true, index: true },
  language: { type: String, default: "Kinyarwanda", trim: true },
  releaseYear: { type: Number, default: null, min: 1900, max: 2100 },
  status: { type: String, enum: ["ongoing", "completed", "removed"], default: "ongoing", index: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });

SeriesSchema.index({ creator: 1, updatedAt: -1 });
export default mongoose.models.Series || mongoose.model("Series", SeriesSchema);
