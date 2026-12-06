import { NextResponse } from "next/server";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await connectDB();
    const current = request.nextUrl.searchParams.get("current") || "";
    const filter = { active: true, contentType: { $ne: "episode" }, $or: [{ status: "published" }, { status: { $exists: false } }] };
    let movies = await Video.find(filter).select("_id title youtubeId channelTitle durationSeconds genre releaseYear").sort({ createdAt: -1 }).limit(20).lean();
    if (current && !movies.some(movie => String(movie._id) === current)) {
      const currentMovie = await Video.findOne({ _id: current, ...filter }).select("_id title youtubeId channelTitle durationSeconds genre releaseYear").lean();
      if (currentMovie) movies = [currentMovie, ...movies.slice(0, 19)];
    }
    return NextResponse.json({ items: movies.map(movie => ({
      _id: String(movie._id), title: movie.title || "Untitled movie",
      channelTitle: movie.channelTitle || "", genre: movie.genre || "Rwandan film",
      releaseYear: movie.releaseYear || null,
      thumbnail: "https://img.youtube.com/vi/"+movie.youtubeId+"/hqdefault.jpg"
    })) });
  } catch (error) {
    console.error("Movie recommendations failed:", error);
    return NextResponse.json({ error: "Movie recommendations unavailable." }, { status: 500 });
  }
}
