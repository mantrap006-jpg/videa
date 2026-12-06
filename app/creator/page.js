import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import CreatorClient from "./CreatorClient";

export const dynamic = "force-dynamic";

export default async function CreatorPage() {
  const token = (await cookies()).get("videa_token")?.value;
  if (!token || !process.env.JWT_SECRET) redirect("/auth?mode=login");

  let session;
  try {
    session = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    redirect("/auth?mode=login");
  }

  await connectDB();
  const user = await User.findById(session.sub).select("role status").lean();

  if (!user || user.status === "suspended" || !["creator", "admin"].includes(user.role)) {
    redirect("/videos");
  }

  return <CreatorClient />;
}
