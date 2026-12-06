import mongoose from "mongoose";

const VideoSchema = new mongoose.Schema(
  {
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    status: { type: String, enum: ["pending", "published", "rejected", "removed"], default: "pending", index: true },
    genre: { type: String, default: "Drama", trim: true, index: true },
    releaseYear: { type: Number, min: 1900, max: 2100, default: null },
    language: { type: String, default: "Kinyarwanda", trim: true },
    rightsConfirmed: { type: Boolean, default: false },
    moderationNote: { type: String, default: "" },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    moderatedAt: { type: Date, default: null },
    views: { type: Number, default: 0, min: 0 },
    title: { type: String, required: true, trim: true },
    titleKey: { type: String, trim: true },
    youtubeUrl: { type: String, required: true, trim: true },
    youtubeId: { type: String, required: true, trim: true },
    channelId: { type: String, default: "", trim: true, index: true },
    channelTitle: { type: String, default: "", trim: true },
    channelThumbnail: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    durationSeconds: { type: Number, default: 0, min: 0 },
    durationVerifiedAt: { type: Date, default: null },
    pointsPerMinute: { type: Number, default: 1, min: 0 },
    rewardPoints: { type: Number, default: 0, min: 0 },
    minimumWatchPercent: { type: Number, default: 80, min: 1, max: 100 },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Unique normalized title for creator submissions; sparse permits older records without titleKey.
VideoSchema.index({ titleKey: 1 }, { unique: true, sparse: true, name: "unique_normalized_video_title" });

export default mongoose.models.Video || mongoose.model("Video", VideoSchema);