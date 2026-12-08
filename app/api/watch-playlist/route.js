import { NextResponse } from "next/server";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";
export const dynamic = "force-dynamic";

const movieFields = "_id title youtubeId channelTitle durationSeconds genre releaseYear contentType series seasonNumber episodeNumber";

function serialize(movie) {
  return {
    _id: String(movie._id),
    title: movie.title || "Untitled movie",
    channelTitle: movie.channelTitle || "",
    genre: movie.genre || "Rwandan film",
    releaseYear: movie.releaseYear || null,
    contentType: movie.contentType || "movie",
    seriesId: movie.series ? String(movie.series._id || movie.series) : null,
    seasonNumber: movie.seasonNumber || null,
    episodeNumber: movie.episodeNumber || null,
    thumbnail: "https://img.youtube.com/vi/" + movie.youtubeId + "/hqdefault.jpg"
  };
}

export async function GET(request) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to watch movies for free.", signInRequired: true }, { status: 401 });
    await connectDB();
    const current = request.nextUrl.searchParams.get("current") || "";
    const published = { active: true, $or: [{ status: "published" }, { status: { $exists: false } }] };
    const currentVideo = current
      ? await Video.findOne({ _id: current, ...published }).select(movieFields).lean()
      : null;

    let episodes = [];
    if (currentVideo?.contentType === "episode" && currentVideo.series) {
      episodes = await Video.find({
        ...published,
        contentType: "episode",
        series: currentVideo.series
      }).select(movieFields).sort({ seasonNumber: 1, episodeNumber: 1, createdAt: 1 }).limit(60).lean();
    }

    const movieFilter = { ...published, contentType: { $ne: "episode" } };
    let movies = await Video.find(movieFilter).select(movieFields).sort({ createdAt: -1 }).limit(20).lean();
    if (currentVideo && currentVideo.contentType !== "episode" && !movies.some(movie => String(movie._id) === current)) {
      movies = [currentVideo, ...movies.slice(0, 19)];
    }

    const episodeItems = episodes.filter(item => String(item._id) !== current).map(serialize);
    const movieItems = movies.map(serialize);
    return NextResponse.json({
      episodes: episodeItems,
      movies: movieItems,
      items: [...episodes, ...movies].map(serialize),
      currentContentType: currentVideo?.contentType || "movie"
    });
  } catch (error) {
    console.error("Movie recommendations failed:", error);
    return NextResponse.json({ error: "Movie recommendations unavailable." }, { status: 500 });
  }
}
