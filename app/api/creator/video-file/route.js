import { NextResponse } from "next/server";
import { handleUpload } from "@vercel/blob/client";
import Video from "@/models/Video";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const session = await getActiveUserFromRequest(request);
        if (!session?.sub) throw new Error("Sign in to upload a movie file.");
        let payload;
        try { payload = JSON.parse(clientPayload || "{}"); } catch { throw new Error("Invalid movie upload details."); }
        await connectDB();
        const user = await User.findById(session.sub).select("role").lean();
        if (!user || !["creator", "admin"].includes(user.role)) throw new Error("Creator access required.");
        const filter = user.role === "admin" ? { _id: payload.videoId } : { _id: payload.videoId, creator: user._id };
        const video = await Video.findOne(filter).select("_id rightsConfirmed status").lean();
        if (!video || video.status !== "published" || video.rightsConfirmed !== true) throw new Error("Movie not found or upload rights not confirmed.");
        return {
          allowedContentTypes: ["video/mp4"],
          maximumSizeInBytes: 2 * 1024 * 1024 * 1024,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ videoId: String(video._id), creatorId: String(user._id) })
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const payload = JSON.parse(tokenPayload || "{}");
        await connectDB();
        const result = await Video.updateOne(
          { _id: payload.videoId, creator: payload.creatorId, status: "published" },
          { $set: { filePath: blob.pathname, fileSize: blob.size, fileContentType: blob.contentType, fileUploadedAt: new Date() } }
        );
        if (!result.matchedCount) throw new Error("Could not attach uploaded movie file.");
      }
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Private movie upload failed:", error);
    return NextResponse.json({ error: error.message || "Could not upload movie file." }, { status: 400 });
  }
}
