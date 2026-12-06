import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Video from "@/models/Video";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function getAuthorizedMovie(request, id) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return { response: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  if (!mongoose.isValidObjectId(id)) return { response: NextResponse.json({ error: "Invalid movie ID." }, { status: 400 }) };

  await connectDB();
  const user = await User.findById(session.sub).select("role").lean();
  if (!user || !["creator", "admin"].includes(user.role)) {
    return { response: NextResponse.json({ error: "Creator access required." }, { status: 403 }) };
  }

  const filter = user.role === "admin" ? { _id: id } : { _id: id, creator: user._id };
  const movie = await Video.findOne(filter);
  if (!movie) return { response: NextResponse.json({ error: "Movie not found." }, { status: 404 }) };
  return { movie, user };
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const authorized = await getAuthorizedMovie(request, id);
    if (authorized.response) return authorized.response;
    const { movie } = authorized;
    if (movie.status === "removed") {
      return NextResponse.json({ error: "Removed movies cannot be edited." }, { status: 409 });
    }

    let body;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }

    const genre = String(body.genre ?? movie.genre).trim().slice(0, 50);
    const language = String(body.language ?? movie.language).trim().slice(0, 40);
    const description = String(body.description ?? movie.description).trim().slice(0, 5000);
    const rawYear = body.releaseYear === undefined ? movie.releaseYear : body.releaseYear;
    const releaseYear = rawYear === "" || rawYear === null ? null : Number(rawYear);
    if (!genre || !language) return NextResponse.json({ error: "Genre and language are required." }, { status: 400 });
    if (releaseYear !== null && (!Number.isInteger(releaseYear) || releaseYear < 1900 || releaseYear > new Date().getFullYear() + 2)) {
      return NextResponse.json({ error: "Enter a valid movie release year." }, { status: 400 });
    }

    movie.genre = genre;
    movie.language = language;
    movie.description = description;
    movie.releaseYear = releaseYear;
    // Any creator change to a published/rejected listing must be reviewed again.
    if (movie.status !== "pending") {
      movie.status = "pending";
      movie.active = false;
      movie.moderationNote = "";
      movie.moderatedBy = null;
      movie.moderatedAt = null;
    }
    await movie.save();
    return NextResponse.json({ message: "Movie updated and submitted for review.", movie });
  } catch (error) {
    console.error("Creator movie update failed:", error);
    return NextResponse.json({ error: "Could not update this movie." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const authorized = await getAuthorizedMovie(request, id);
    if (authorized.response) return authorized.response;
    const { movie } = authorized;
    if (movie.status === "removed") {
      return NextResponse.json({ message: "Movie is already removed." });
    }

    // Soft-delete so moderation history and existing references remain intact.
    movie.status = "removed";
    movie.active = false;
    movie.moderationNote = "Removed by creator.";
    await movie.save();
    return NextResponse.json({ message: "Movie removed from your library." });
  } catch (error) {
    console.error("Creator movie removal failed:", error);
    return NextResponse.json({ error: "Could not remove this movie." }, { status: 500 });
  }
}
