import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Comment from "@/models/Comment";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function requirePublishedVideo(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Video.findOne({
    _id: id,
    active: true,
    $or: [{ status: "published" }, { status: { $exists: false } }]
  }).select("_id").lean();
}

export async function GET(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to view and add comments." }, { status: 401 });
    const { id } = await params;
    await connectDB();
    const video = await requirePublishedVideo(id);
    if (!video) return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    const comments = await Comment.find({ video: id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("author", "name")
      .lean();
    return NextResponse.json({ comments: comments.map(comment => ({
      id: String(comment._id),
      author: comment.author?.name || "Videa member",
      text: comment.text,
      createdAt: comment.createdAt
    })) });
  } catch (error) {
    console.error("Load comments error:", error);
    return NextResponse.json({ error: "Could not load comments." }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in to add a comment." }, { status: 401 });
    const { id } = await params;
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) return NextResponse.json({ error: "Write a comment first." }, { status: 400 });
    if (text.length > 1000) return NextResponse.json({ error: "Comments must be 1,000 characters or fewer." }, { status: 400 });
    await connectDB();
    const video = await requirePublishedVideo(id);
    if (!video) return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    const comment = await Comment.create({ video: id, author: session.sub, text });
    const populated = await Comment.findById(comment._id).populate("author", "name").lean();
    return NextResponse.json({ comment: {
      id: String(populated._id),
      author: populated.author?.name || session.name || "Videa member",
      text: populated.text,
      createdAt: populated.createdAt
    } }, { status: 201 });
  } catch (error) {
    console.error("Create comment error:", error);
    return NextResponse.json({ error: "Could not post your comment." }, { status: 500 });
  }
}
