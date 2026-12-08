import { NextResponse } from "next/server";
import Series from "@/models/Series";
import Playlist from "@/models/Playlist";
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

export async function GET(request) {
  try {
    const auth = await getCreator(request);
    if (auth.response) return auth.response;
    const filter = auth.user.role === "admin" ? { status: { $ne: "removed" } } : { creator: auth.user._id, status: { $ne: "removed" } };
    const series = await Series.find(filter).sort({ updatedAt: -1 }).lean();
    return NextResponse.json({ series });
  } catch (error) {
    console.error("Creator series list failed:", error);
    return NextResponse.json({ error: "Could not load series." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await getCreator(request);
    if (auth.response) return auth.response;
    let body;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
    const title = String(body.title || "").trim().slice(0, 160);
    const description = String(body.description || "").trim().slice(0, 5000);
    const genre = String(body.genre || "Drama").trim().slice(0, 50);
    const language = String(body.language || "Kinyarwanda").trim().slice(0, 40);
    const releaseYear = body.releaseYear ? Number(body.releaseYear) : null;
    if (title.length < 2) return NextResponse.json({ error: "Series title must contain at least 2 characters." }, { status: 400 });
    if (releaseYear !== null && (!Number.isInteger(releaseYear) || releaseYear < 1900 || releaseYear > new Date().getFullYear() + 2)) return NextResponse.json({ error: "Enter a valid release year." }, { status: 400 });
    const series = await Series.create({ creator: auth.user._id, title, description, genre, language, releaseYear, status: "ongoing", active: true });
    const playlist = await Playlist.create({ creator: auth.user._id, series: series._id, title, description: description || "Episodes from " + title, movies: [] });
    return NextResponse.json({ message: "Series catalogue created. Its automatic episode playlist is ready.", series, playlist }, { status: 201 });
  } catch (error) {
    console.error("Series catalogue creation failed:", error);
    return NextResponse.json({ error: "Could not create series catalogue." }, { status: 500 });
  }
}
