import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Playlist from "@/models/Playlist";
import Video from "@/models/Video";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";
async function authorizedPlaylist(request, id) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return { response: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  if (!mongoose.isValidObjectId(id)) return { response: NextResponse.json({ error: "Invalid playlist ID." }, { status: 400 }) };
  await connectDB();
  const user = await User.findById(session.sub).select("role").lean();
  if (!user || !["creator", "admin"].includes(user.role)) return { response: NextResponse.json({ error: "Creator access required." }, { status: 403 }) };
  const filter = user.role === "admin" ? { _id: id } : { _id: id, creator: user._id };
  const playlist = await Playlist.findOne(filter);
  if (!playlist) return { response: NextResponse.json({ error: "Playlist not found." }, { status: 404 }) };
  if (playlist.series) return { response: NextResponse.json({ error: "Series playlists are managed automatically when you add or remove episodes." }, { status: 403 }) };
  return { playlist, user };
}
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const auth = await authorizedPlaylist(request, id);
    if (auth.response) return auth.response;
    let body; try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
    const title = String(body.title || "").trim().slice(0, 80);
    const description = String(body.description || "").trim().slice(0, 500);
    const movieIds = Array.isArray(body.movieIds) ? [...new Set(body.movieIds.map(String))] : [];
    if (title.length < 2) return NextResponse.json({ error: "Playlist name must contain at least 2 characters." }, { status: 400 });
    if (!movieIds.length || movieIds.length > 100 || movieIds.some(movieId => !mongoose.isValidObjectId(movieId))) return NextResponse.json({ error: "Select between 1 and 100 valid movies." }, { status: 400 });
    const ownerFilter = auth.user.role === "admin" ? { _id: { $in: movieIds }, status: { $ne: "removed" } } : { _id: { $in: movieIds }, creator: auth.user._id, status: { $ne: "removed" } };
    const count = await Video.countDocuments(ownerFilter);
    if (count !== movieIds.length) return NextResponse.json({ error: "Playlists can only contain movies from your own library." }, { status: 403 });
    auth.playlist.title = title; auth.playlist.description = description; auth.playlist.movies = movieIds;
    await auth.playlist.save();
    return NextResponse.json({ message: "Playlist updated.", playlist: auth.playlist });
  } catch (error) { console.error("Creator playlist update failed:", error); return NextResponse.json({ error: "Could not update playlist." }, { status: 500 }); }
}
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const auth = await authorizedPlaylist(request, id);
    if (auth.response) return auth.response;
    await auth.playlist.deleteOne();
    return NextResponse.json({ message: "Playlist deleted." });
  } catch (error) { console.error("Creator playlist delete failed:", error); return NextResponse.json({ error: "Could not delete playlist." }, { status: 500 }); }
}
