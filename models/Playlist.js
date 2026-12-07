import mongoose from "mongoose";

const PlaylistSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  series: { type: mongoose.Schema.Types.ObjectId, ref: "Series", default: null, index: true },
  title: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, default: "", trim: true, maxlength: 500 },
  movies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Video" }]
}, { timestamps: true });

PlaylistSchema.index({ creator: 1, updatedAt: -1 });

export default mongoose.models.Playlist || mongoose.model("Playlist", PlaylistSchema);
