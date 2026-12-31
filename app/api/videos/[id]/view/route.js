import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";
import Video from "@/models/Video";
import ViewEvent from "@/models/ViewEvent";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    const session = await getActiveUserFromRequest(request);
    if (!session?.sub) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid video." }, { status: 400 });

    await connectDB();
    const video = await Video.findOne({
      _id: id,
      active: true,
      $or: [{ status: "published" }, { status: { $exists: false } }]
    }).select("_id").lean();
    if (!video) return NextResponse.json({ error: "Video unavailable." }, { status: 404 });

    const day = new Date().toISOString().slice(0, 10);
    try {
      const result = await ViewEvent.updateOne(
        { video: video._id, viewer: session.sub, day },
        { $setOnInsert: { video: video._id, viewer: session.sub, day, createdAt: new Date() } },
        { upsert: true }
      );
      if (result.upsertedCount > 0) {
        await Video.updateOne({ _id: video._id }, { $inc: { views: 1 } });
        return NextResponse.json({ ok: true, counted: true }, { headers: { "Cache-Control": "no-store" } });
      }
    } catch (error) {
      if (error?.code !== 11000) throw error;
    }
    return NextResponse.json({ ok: true, counted: false }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Video view tracking error:", error);
    return NextResponse.json({ error: "Could not record video view." }, { status: 500 });
  }
}
