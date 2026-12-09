import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Video from "@/models/Video";
import Series from "@/models/Series";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to watch movies for free.", signInRequired: true }, { status: 401 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid movie." }, { status: 400 });
    await connectDB();
    const movie = await Video.findOne({
      _id: id, active: true,
      $or: [{ status: "published" }, { status: { $exists: false } }]
    }).select("title description youtubeId channelTitle channelId durationSeconds genre language releaseYear creator contentType series seasonNumber episodeNumber episodeTitle filePath fileSize fileContentType").lean();
    if (!movie) return NextResponse.json({ error: "This movie is not available." }, { status: 404 });
    const series = movie.series ? await Series.findById(movie.series).select("title status").lean() : null;
    return NextResponse.json({ movie: {
      id: String(movie._id), title: movie.title, description: movie.description || "",
      youtubeId: movie.youtubeId, channelTitle: movie.channelTitle || "",
      channelId: movie.channelId || "", durationSeconds: movie.durationSeconds || 0,
      genre: movie.genre || "Rwandan film", language: movie.language || "Kinyarwanda",
      releaseYear: movie.releaseYear || null,
      contentType: movie.contentType || "movie",
      seasonNumber: movie.seasonNumber || null,
      episodeNumber: movie.episodeNumber || null,
      episodeTitle: movie.episodeTitle || "",
      hasOfflineFile: Boolean(movie.filePath),
      fileSize: movie.fileSize || 0,
      series: series ? { id: String(movie.series), title: series.title, status: series.status } : null
    } });
  } catch (error) {
    console.error("Movie details error:", error);
    return NextResponse.json({ error: "Could not load this movie." }, { status: 500 });
  }
}
