import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Series from "@/models/Series";
import Video from "@/models/Video";
import Playlist from "@/models/Playlist";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";
import { extractYouTubeId, getYouTubeVideoDetails } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Please log in." }, { status: 401 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid series." }, { status: 400 });
    await connectDB();
    const user = await User.findById(session.sub).select("role").lean();
    if (!user || !["creator", "admin"].includes(user.role)) return NextResponse.json({ error: "Creator access required." }, { status: 403 });
    const seriesFilter = user.role === "admin" ? { _id: id, active: true } : { _id: id, creator: user._id, active: true };
    const series = await Series.findOne(seriesFilter);
    if (!series || series.status === "removed") return NextResponse.json({ error: "Series catalogue not found." }, { status: 404 });
    let body;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
    if (body.rightsConfirmed !== true) return NextResponse.json({ error: "Confirm that you own or are authorized to upload this episode." }, { status: 400 });
    const youtubeUrl = String(body.youtubeUrl || "").trim();
    const youtubeId = extractYouTubeId(youtubeUrl);
    if (!youtubeId) return NextResponse.json({ error: "Enter a valid YouTube episode URL." }, { status: 400 });
    const seasonNumber = Math.max(1, Math.min(100, Number.parseInt(body.seasonNumber || "1", 10) || 1));
    const existing = await Video.findOne({ youtubeId }).select("_id").lean();
    if (existing) return NextResponse.json({ error: "This YouTube video has already been added to Videa." }, { status: 409 });
    let details;
    try {
      details = await getYouTubeVideoDetails(youtubeId);
      if (!details.title || !details.durationSeconds) throw new Error("Incomplete YouTube metadata.");
    } catch (error) {
      const message = error.message || "";
      return NextResponse.json({ error: message.includes("YOUTUBE_API_KEY") || message.includes("quotaExceeded") ? "YouTube metadata lookup is unavailable. Check the YOUTUBE_API_KEY setting and API quota." : "Could not verify this YouTube episode. Check that it is available and try again." }, { status: 502 });
    }
    const episodeCount = await Video.countDocuments({ series: series._id, contentType: "episode", seasonNumber });
    const episodeNumber = episodeCount + 1;
    const episode = await Video.create({
      creator: series.creator, contentType: "episode", series: series._id, seasonNumber, episodeNumber,
      episodeTitle: details.title, title: details.title, titleKey: details.title.toLocaleLowerCase().replace(/\s+/g, " "),
      youtubeUrl, youtubeId, channelId: details.channelId || "", channelTitle: details.channelTitle || "",
      channelThumbnail: details.channelThumbnail || "", description: String(body.description || details.description || "").slice(0, 5000),
      durationSeconds: details.durationSeconds, durationVerifiedAt: new Date(), genre: series.genre,
      language: series.language, releaseYear: series.releaseYear, rightsConfirmed: true, status: "published", active: true
    });
    await Playlist.findOneAndUpdate({ series: series._id }, { $addToSet: { movies: episode._id } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    return NextResponse.json({ message: "Episode published and added to the series playlist.", episode }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ error: "This episode has already been added." }, { status: 409 });
    console.error("Episode upload failed:", error);
    return NextResponse.json({ error: "Could not add episode." }, { status: 500 });
  }
}
