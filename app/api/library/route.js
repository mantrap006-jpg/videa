import { NextResponse } from "next/server";
import mongoose from "mongoose";
import SavedVideo from "@/models/SavedVideo";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

const publicVideoFilter = {
  active: { $ne: false },
  $or: [{ status: "published" }, { status: { $exists: false } }]
};

export async function GET(request) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to open your library." }, { status: 401 });
    await connectDB();
    const saved = await SavedVideo.find({ user: session.sub })
      .sort({ createdAt: -1 })
      .populate({ path: "video", match: publicVideoFilter, select: "title description youtubeId genre language releaseYear contentType series seasonNumber episodeNumber createdAt" })
      .lean();
    const items = saved.filter(item => item.video).map(item => ({
      id: String(item.video._id),
      savedAt: item.createdAt,
      title: item.video.title,
      description: item.video.description || "",
      thumbnail: "https://img.youtube.com/vi/" + item.video.youtubeId + "/hqdefault.jpg",
      genre: item.video.genre || "Rwandan film",
      language: item.video.language || "Kinyarwanda",
      releaseYear: item.video.releaseYear || null,
      contentType: item.video.contentType || "movie",
      seasonNumber: item.video.seasonNumber || null,
      episodeNumber: item.video.episodeNumber || null
    }));
    return NextResponse.json({ items });
  } catch (error) {
    console.error("Load saved library error:", error);
    return NextResponse.json({ error: "Could not load your library." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to save movies." }, { status: 401 });
    const body = await request.json();
    const videoId = typeof body.videoId === "string" ? body.videoId : "";
    if (!mongoose.isValidObjectId(videoId)) return NextResponse.json({ error: "Invalid movie." }, { status: 400 });
    await connectDB();
    const video = await Video.findOne({ _id: videoId, ...publicVideoFilter }).select("_id").lean();
    if (!video) return NextResponse.json({ error: "This movie is not available to save." }, { status: 404 });
    await SavedVideo.updateOne(
      { user: session.sub, video: videoId },
      { $setOnInsert: { user: session.sub, video: videoId } },
      { upsert: true }
    );
    return NextResponse.json({ saved: true });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ saved: true });
    console.error("Save movie error:", error);
    return NextResponse.json({ error: "Could not save this movie." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to manage your library." }, { status: 401 });
    const body = await request.json();
    const videoId = typeof body.videoId === "string" ? body.videoId : "";
    if (!mongoose.isValidObjectId(videoId)) return NextResponse.json({ error: "Invalid movie." }, { status: 400 });
    await connectDB();
    await SavedVideo.deleteOne({ user: session.sub, video: videoId });
    return NextResponse.json({ saved: false });
  } catch (error) {
    console.error("Remove saved movie error:", error);
    return NextResponse.json({ error: "Could not remove this movie." }, { status: 500 });
  }
}
