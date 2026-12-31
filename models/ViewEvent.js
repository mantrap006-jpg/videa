import mongoose from "mongoose";

const ViewEventSchema = new mongoose.Schema({
  video: { type: mongoose.Schema.Types.ObjectId, ref: "Video", required: true },
  viewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

ViewEventSchema.index({ video: 1, viewer: 1, day: 1 }, { unique: true });
ViewEventSchema.index({ day: 1 });

export default mongoose.models.ViewEvent || mongoose.model("ViewEvent", ViewEventSchema);
