import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";
import User from "@/models/User";
import Video from "@/models/Video";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectDB();
    const admin = await User.findById(session.sub).select("role status").lean();
    if (!admin || admin.role !== "admin" || admin.status === "suspended") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const params = new URL(request.url).searchParams;
    const limit = Math.max(5, Math.min(50, Number.parseInt(params.get("limit") || "20", 10) || 20));
    const videos = await Video.find({
      active: true,
      $or: [{ status: "published" }, { status: { $exists: false } }]
    })
      .select("title views contentType language youtubeId createdAt")
      .sort({ views: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({
      videos: videos.map((video) => ({
        id: String(video._id),
        title: video.title || "Untitled video",
        views: Number(video.views || 0),
        contentType: video.contentType || "movie",
        language: video.language || "—",
        youtubeId: video.youtubeId || "",
        createdAt: video.createdAt || null
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load most viewed videos." }, { status: 500 });
  }
}
