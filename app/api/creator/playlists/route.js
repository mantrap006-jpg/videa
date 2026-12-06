import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Playlist from "@/models/Playlist";
import Video from "@/models/Video";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function getCreator(request) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return { response: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  await connectDB();
  const user = await User.findById(session.sub).select("role").lean();
  if (!user || !["creator", "admin"].includes(user.role)) return { response: NextResponse.json({ error: "Creator access required." }, { status: 403 }) };
  return { user };
}
function parseBody(body) {
  const title = String(body.title || "").trim().slice(0, 80);
  const description = String(body.description || "").trim().slice(0, 500);
  const movieIds = Array.isArray(body.movieIds) ? [...new Set(body.movieIds.map(String))] : [];
  if (title.length < 2) return { error: "Playlist name must contain at least 2 characters." };
  if (!movieIds.length || movieIds.length > 100 || movieIds.some(id => !mongoose.isValidObjectId(id))) return { error: "Select between 1 and 100 valid movies." };
  return { title, description, movieIds };
}
export async function GET(request) {
  try {
    const auth = await getCreator(request);
    if (auth.response) return auth.response;
    const filter = auth.user.role === "admin" ? {} : { creator: auth.user._id };
    const playlists = await Playlist.find(filter).sort({ updatedAt: -1 }).populate({ path: "movies", select: "title youtubeId status genre language" }).lean();
    return NextResponse.json({ playlists });
  } catch (error) { console.error("Creator playlist list failed:", error); return NextResponse.json({ error: "Could not load playlists." }, { status: 500 }); }
}
export async function POST(request) {
  try {
    const auth = await getCreator(request);
    if (auth.response) return auth.response;
    let body; try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
    const parsed = parseBody(body);
    if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const ownerFilter = auth.user.role === "admin" ? { _id: { $in: parsed.movieIds }, status: { $ne: "removed" } } : { _id: { $in: parsed.movieIds }, creator: auth.user._id, status: { $ne: "removed" } };
    const count = await Video.countDocuments(ownerFilter);
    if (count !== parsed.movieIds.length) return NextResponse.json({ error: "Playlists can only contain movies from your own library." }, { status: 403 });
    const playlist = await Playlist.create({ creator: auth.user._id, title: parsed.title, description: parsed.description, movies: parsed.movieIds });
    return NextResponse.json({ message: "Playlist created.", playlist }, { status: 201 });
  } catch (error) { console.error("Creator playlist create failed:", error); return NextResponse.json({ error: "Could not create playlist." }, { status: 500 }); }
}
