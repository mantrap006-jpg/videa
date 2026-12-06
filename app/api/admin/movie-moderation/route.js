import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Video from "@/models/Video";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function requireAdmin(request) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return { response: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  await connectDB();
  const user = await User.findById(session.sub).select("role").lean();
  if (!user || user.role !== "admin") return { response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  return { user };
}

export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const status = request.nextUrl.searchParams.get("status") || "pending";
  if (!["pending", "published", "rejected", "removed"].includes(status)) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  }
  const movies = await Video.find({ status }).populate("creator", "name email").sort({ createdAt: -1 }).limit(100).lean();
  return NextResponse.json({ movies });
}

export async function PATCH(request) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const { movieId, status, note = "" } = body;
    if (!mongoose.isValidObjectId(movieId)) return NextResponse.json({ error: "Invalid movie." }, { status: 400 });
    if (!["published", "rejected", "removed"].includes(status)) return NextResponse.json({ error: "Choose published, rejected or removed." }, { status: 400 });
    const movie = await Video.findById(movieId);
    if (!movie) return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    movie.status = status;
    movie.active = status === "published";
    movie.moderationNote = String(note).trim().slice(0, 1000);
    movie.moderatedBy = auth.user._id;
    movie.moderatedAt = new Date();
    await movie.save();
    return NextResponse.json({ movie, message: status === "published" ? "Movie published." : "Movie status updated." });
  } catch (error) {
    console.error("Movie moderation failed:", error);
    return NextResponse.json({ error: "Could not update movie status." }, { status: 500 });
  }
}
