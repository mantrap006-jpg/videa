import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    googleId: { type: String, unique: true, sparse: true },
    role: {
      type: String,
      enum: ["viewer", "user", "creator", "admin"],
      default: "viewer"
    },
    activeWatchSessionId: { type: String, default: null },
    activeWatchLastSeenAt: { type: Date, default: null },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true }
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
