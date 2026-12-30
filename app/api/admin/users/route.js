import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getActiveUserFromRequest } from "@/lib/auth";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const session = await getActiveUserFromRequest(request);
  if (!session?.sub) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const admin = await User.findById(session.sub).select("role status").lean();
  if (!admin || admin.role !== "admin" || admin.status === "suspended") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  try {
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Math.min(100000, Number.parseInt(params.get("page") || "1", 10) || 1));
    const limit = 20;
    const search = String(params.get("q") || "").trim().slice(0, 100);
    const role = String(params.get("role") || "all");
    const filter = {};
    if (["viewer", "user", "creator", "admin"].includes(role)) filter.role = role;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } }
      ];
    }
    const [users, total] = await Promise.all([
      User.find(filter).select("name email role status createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter)
    ]);
    return NextResponse.json({
      users: users.map((user) => ({
        id: String(user._id),
        name: user.name || "Unnamed user",
        email: user.email,
        role: user.role || "viewer",
        status: user.status || "active",
        createdAt: user.createdAt || null
      })),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load user accounts." }, { status: 500 });
  }
}
