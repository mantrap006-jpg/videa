import mongoose from "mongoose";

const VideoSchema = new mongoose.Schema(
  {
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    contentType: { type: String, enum: ["movie", "episode"], default: "movie", index: true },
    series: { type: mongoose.Schema.Types.ObjectId, ref: "Series", default: null, index: true },
    seasonNumber: { type: Number, default: null, min: 1 },
    episodeNumber: { type: Number, default: null, min: 1 },
    episodeTitle: { type: String, default: "", trim: true },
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
    youtubeUrl: { type: String, default: "", trim: true },
    youtubeId: { type: String, default: "", trim: true },
    filePath: { type: String, default: "", trim: true },
    fileSize: { type: Number, default: 0, min: 0 },
    fileContentType: { type: String, default: "", trim: true },
    fileUploadedAt: { type: Date, default: null },
    channelId: { type: String, default: "", trim: true, index: true },
    channelTitle: { type: String, default: "", trim: true },
    channelThumbnail: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    durationSeconds: { type: Number, default: 0, min: 0 },
    durationVerifiedAt: { type: Date, default: null },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// A movie's YouTube video ID is its unique source identifier. Titles are not unique:
 // different films may legitimately share the same title.
VideoSchema.index(
  { youtubeId: 1 },
  { unique: true, name: "unique_youtube_video_id", partialFilterExpression: { youtubeId: { $type: "string", $gt: "" } } }
);
VideoSchema.index({ titleKey: 1 }, { name: "video_title_key" });

export default mongoose.models.Video || mongoose.model("Video", VideoSchema);
