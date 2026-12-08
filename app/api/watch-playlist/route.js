import { NextResponse } from "next/server";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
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
    await connectDB();
    const current = request.nextUrl.searchParams.get("current") || "";
    const published = { active: true, status: "published" };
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

    const movieFilter = {
      ...published,
      contentType: { $ne: "episode" }
    };
    let movies = await Video.find(movieFilter)
      .select(movieFields)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    if (currentVideo && currentVideo.contentType !== "episode" && !movies.some(movie => String(movie._id) === current)) {
      movies = [currentVideo, ...movies.slice(0, 19)];
    }

    const episodeIds = new Set(episodes.map(item => String(item._id)));
    const remainingMovies = movies.filter(item => !episodeIds.has(String(item._id)));
    return NextResponse.json({
      items: [...episodes, ...remainingMovies].map(serialize),
      sectionTitle: currentVideo?.contentType === "episode" ? "More episodes" : "More movies",
      currentContentType: currentVideo?.contentType || "movie"
    });
  } catch (error) {
    console.error("Movie recommendations failed:", error);
    return NextResponse.json({ error: "Movie recommendations unavailable." }, { status: 500 });
  }
}
