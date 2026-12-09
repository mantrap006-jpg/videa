import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import mongoose from "mongoose";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to watch this movie." }, { status: 401 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid movie." }, { status: 400 });
    await connectDB();
    const movie = await Video.findOne({ _id: id, active: true, status: "published" }).select("filePath fileContentType title").lean();
    if (!movie?.filePath) return NextResponse.json({ error: "An offline-ready MP4 is not available for this movie." }, { status: 404 });
    const blob = await get(movie.filePath, { access: "private" });
    if (!blob || blob.statusCode !== 200) return NextResponse.json({ error: "Movie file not found." }, { status: 404 });
    return new Response(blob.stream, {
      headers: {
        "Content-Type": movie.fileContentType || blob.blob.contentType || "video/mp4",
        "Content-Disposition": "inline; filename=\"" + String(movie.title || "videa-movie").replace(/[^a-z0-9._-]/gi, "_") + ".mp4\"",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store"
      }
    });
  } catch (error) {
    console.error("Private movie stream failed:", error);
    return NextResponse.json({ error: "Could not play this movie file." }, { status: 500 });
  }
}
