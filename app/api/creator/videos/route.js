import { NextResponse } from "next/server";
import Video from "@/models/Video";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";
import { extractYouTubeId, getYouTubeVideoDetails } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Please log in." }, { status: 401 });
    await connectDB();
    const user = await User.findById(session.sub).select("role").lean();
    if (!user || !["creator", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Creator access required." }, { status: 403 });
    }
    const filter = user.role === "admin" ? {} : { creator: user._id };
    const videos = await Video.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return NextResponse.json({ videos });
  } catch (error) {
    console.error("Creator movie list failed:", error);
    return NextResponse.json({ error: "Could not load your movie submissions." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Please log in." }, { status: 401 });

    await connectDB();
    const user = await User.findById(session.sub).select("role").lean();
    if (!user || !["creator", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Creator access required." }, { status: 403 });
    }

    let body;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }

    const youtubeUrl = String(body.youtubeUrl || "").trim();
    const genre = String(body.genre || "Drama").trim().slice(0, 50);
    const language = String(body.language || "Kinyarwanda").trim().slice(0, 40);
    const releaseYear = body.releaseYear ? Number(body.releaseYear) : null;
    if (!youtubeUrl) return NextResponse.json({ error: "YouTube URL is required." }, { status: 400 });
    if (body.rightsConfirmed !== true) {
      return NextResponse.json({ error: "Please confirm that you own or are authorized to submit and promote this movie." }, { status: 400 });
    }
    if (releaseYear !== null && (!Number.isInteger(releaseYear) || releaseYear < 1900 || releaseYear > new Date().getFullYear() + 2)) {
      return NextResponse.json({ error: "Enter a valid movie release year." }, { status: 400 });
    }

    const youtubeId = extractYouTubeId(youtubeUrl);
    if (!youtubeId) return NextResponse.json({ error: "Please provide a valid YouTube video URL." }, { status: 400 });

    let details;
    try {
      details = await getYouTubeVideoDetails(youtubeId);
      if (!details.durationSeconds) throw new Error("YouTube returned no video duration.");
    } catch (error) {
      const message = error.message || "";
      return NextResponse.json({
        error: message.includes("YOUTUBE_API_KEY") || message.includes("quotaExceeded")
          ? "YouTube metadata lookup is unavailable. Check the existing YOUTUBE_API_KEY configuration and API quota."
          : "Videa could not verify this YouTube video. Check that it is available and try again."
      }, { status: 502 });
    }

    const existing = await Video.findOne({ youtubeId }).select("_id title").lean();
    if (existing) return NextResponse.json({ error: "This YouTube video has already been submitted to Videa." }, { status: 409 });

    const title = String(details.title || "").trim();
    if (!title) return NextResponse.json({ error: "YouTube did not provide a valid movie title." }, { status: 422 });
    const titleKey = title.toLocaleLowerCase().replace(/\s+/g, " ");

    const video = await Video.create({
      creator: user._id,
      title,
      titleKey,
      youtubeUrl,
      youtubeId,
      channelId: details.channelId || "",
      channelTitle: details.channelTitle || "",
      channelThumbnail: details.channelThumbnail || "",
      description: String(body.description || details.description || "").slice(0, 5000),
      durationSeconds: details.durationSeconds,
      durationVerifiedAt: new Date(),
      genre,
      language,
      releaseYear,
      rightsConfirmed: true,
      status: "pending",
      active: false,
      pointsPerMinute: 0,
      rewardPoints: 0
    });

    return NextResponse.json({
      message: "Movie submitted successfully. It will appear in the public catalogue after content review.",
      video
    }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ error: "This movie has already been submitted." }, { status: 409 });
    console.error("Creator movie submission failed:", error);
    return NextResponse.json({ error: "Could not submit this movie." }, { status: 500 });
  }
}
