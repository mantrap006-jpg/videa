import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Series from "@/models/Series";
import Video from "@/models/Video";
import Playlist from "@/models/Playlist";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Please log in." }, { status: 401 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid series." }, { status: 400 });
    await connectDB();
    const user = await User.findById(session.sub).select("role").lean();
    if (!user || !["creator", "admin"].includes(user.role)) return NextResponse.json({ error: "Creator access required." }, { status: 403 });
    const filter = user.role === "admin" ? { _id: id } : { _id: id, creator: user._id };
    const series = await Series.findOne(filter);
    if (!series || series.status === "removed") return NextResponse.json({ error: "Series not found." }, { status: 404 });
    let body;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
    if (typeof body.completed === "boolean") series.status = body.completed ? "completed" : "ongoing";
    if (body.title !== undefined) series.title = String(body.title).trim().slice(0, 160);
    if (body.description !== undefined) series.description = String(body.description).trim().slice(0, 5000);
    if (!series.title || series.title.length < 2) return NextResponse.json({ error: "Series title is required." }, { status: 400 });
    await series.save();
    return NextResponse.json({ message: series.status === "completed" ? "Series marked as complete." : "Series updated.", series });
  } catch (error) {
    console.error("Series update failed:", error);
    return NextResponse.json({ error: "Could not update series." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Please log in." }, { status: 401 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid series." }, { status: 400 });
    await connectDB();
    const user = await User.findById(session.sub).select("role").lean();
    if (!user || !["creator", "admin"].includes(user.role)) return NextResponse.json({ error: "Creator access required." }, { status: 403 });
    const filter = user.role === "admin" ? { _id: id } : { _id: id, creator: user._id };
    const series = await Series.findOne(filter);
    if (!series) return NextResponse.json({ error: "Series not found." }, { status: 404 });
    series.status = "removed"; series.active = false; await series.save();
    await Video.updateMany({ series: series._id }, { $set: { active: false, status: "removed" } });
    await Playlist.deleteOne({ series: series._id });
    return NextResponse.json({ message: "Series and its episodes removed." });
  } catch (error) {
    console.error("Series removal failed:", error);
    return NextResponse.json({ error: "Could not remove series." }, { status: 500 });
  }
}
