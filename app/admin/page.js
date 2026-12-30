import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import User from "@/models/User";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import AdminMovies from "./AdminMovies";
import AdminAnnouncements from "./AdminAnnouncements";
import AdminAnalytics from "./AdminAnalytics";
import AdminUsers from "./AdminUsers";
import AdminTopVideos from "./AdminTopVideos";
import "./admin-movies.css";
import "./admin-announcements.css";
import { Users, Clapperboard, Eye, Clock3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const token = (await cookies()).get("videa_token")?.value;
  if (!token || !process.env.JWT_SECRET) redirect("/admin/login");
  let session;
  try { session = jwt.verify(token, process.env.JWT_SECRET); }
  catch { redirect("/admin/login"); }
  if (!session?.sub) redirect("/admin/login");

  await connectDB();
  const admin = await User.findById(session.sub).select("role status").lean();
  if (!admin || admin.status === "suspended" || admin.role !== "admin") redirect("/auth?mode=login");

  const [users, creators, published, pending] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: "creator" }),
    Video.countDocuments({ active: true, $or: [{ status: "published" }, { status: { $exists: false } }] }),
    Video.countDocuments({ status: "pending" })
  ]);

  return <div className="videa-admin-movies">
    <header className="videa-admin-heading"><div><span className="eyebrow">VIDEA ADMINISTRATION</span><h1>Movie platform control</h1><p>Manage creator submissions, published movies, platform announcements and accounts.</p></div><a href="/" target="_blank" rel="noreferrer">View website ↗</a></header>
    <section className="videa-admin-stats">
      <article><Users size={20}/><span><small>Total accounts</small><strong>{users.toLocaleString()}</strong></span></article>
      <article><Clapperboard size={20}/><span><small>Creators</small><strong>{creators.toLocaleString()}</strong></span></article>
      <article><Eye size={20}/><span><small>Published movies</small><strong>{published.toLocaleString()}</strong></span></article>
      <article><Clock3 size={20}/><span><small>Pending review</small><strong>{pending.toLocaleString()}</strong></span></article>
    </section>
    <AdminAnalytics/>
    <AdminUsers/>
    <AdminTopVideos/>
    <AdminAnnouncements/>
    <AdminMovies/>
  </div>;
}
