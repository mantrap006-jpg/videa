import { NextResponse } from "next/server";
import Announcement from "@/models/Announcement";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await connectDB();
    const session = await getActiveUserFromRequest(request);
    let isAdmin = false;
    if (session?.sub) {
      const user = await User.findById(session.sub).select("role").lean();
      isAdmin = user?.role === "admin";
    }
    const filter = isAdmin ? {} : { status: "published" };
    const announcements = await Announcement.find(filter)
      .sort({ publishedAt: -1, createdAt: -1 }).limit(100).lean();
    return NextResponse.json({ announcements });
  } catch (error) {
    console.error("Announcements fetch failed:", error);
    return NextResponse.json({ error: "Could not load announcements." }, { status: 500 });
  }
}

async function requireAdmin(request) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return null;
  const user = await User.findById(session.sub).select("role").lean();
  return user?.role === "admin" ? user : null;
}

export async function POST(request) {
  try {
    await connectDB();
    const admin = await requireAdmin(request);
    if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    const body = await request.json();
    const title = String(body.title || "").trim().slice(0, 180);
    const content = String(body.body || "").trim().slice(0, 10000);
    const category = ["announcement", "platform-update", "maintenance"].includes(body.category) ? body.category : "announcement";
    const status = body.status === "published" ? "published" : "draft";
    if (!title || !content) return NextResponse.json({ error: "Enter both a title and announcement message." }, { status: 400 });
    const announcement = await Announcement.create({
      title, body: content, category, status,
      publishedAt: status === "published" ? new Date() : null,
      createdBy: admin._id
    });
    return NextResponse.json({ announcement, message: status === "published" ? "Announcement published." : "Draft saved." }, { status: 201 });
  } catch (error) {
    console.error("Announcement create failed:", error);
    return NextResponse.json({ error: "Could not save this announcement." }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    await connectDB();
    const admin = await requireAdmin(request);
    if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    const { id, status } = await request.json();
    if (!id || !["draft", "published"].includes(status)) return NextResponse.json({ error: "Invalid announcement update." }, { status: 400 });
    const announcement = await Announcement.findByIdAndUpdate(id, {
      status, publishedAt: status === "published" ? new Date() : null
    }, { new: true, runValidators: true }).lean();
    if (!announcement) return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
    return NextResponse.json({ announcement, message: status === "published" ? "Announcement published." : "Announcement unpublished." });
  } catch (error) {
    console.error("Announcement update failed:", error);
    return NextResponse.json({ error: "Could not update this announcement." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await connectDB();
    const admin = await requireAdmin(request);
    if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: "Announcement ID is required." }, { status: 400 });
    const deleted = await Announcement.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
    return NextResponse.json({ message: "Announcement deleted." });
  } catch (error) {
    console.error("Announcement delete failed:", error);
    return NextResponse.json({ error: "Could not delete this announcement." }, { status: 500 });
  }
}
