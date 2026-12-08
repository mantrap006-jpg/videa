import mongoose from "mongoose";

const AnnouncementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  body: { type: String, required: true, trim: true, maxlength: 10000 },
  category: { type: String, enum: ["announcement", "platform-update", "maintenance"], default: "announcement", index: true },
  status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
  publishedAt: { type: Date, default: null, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

AnnouncementSchema.index({ status: 1, publishedAt: -1 });
export default mongoose.models.Announcement || mongoose.model("Announcement", AnnouncementSchema);
