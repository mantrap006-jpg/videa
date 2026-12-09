import mongoose from "mongoose";
import Video from "@/models/Video";
import Series from "@/models/Series";
import { connectDB } from "@/lib/mongodb";

const SITE_URL = "https://videapro.site";

export const revalidate = 3600;

export default async function sitemap() {
  const staticPages = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/videos`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.3 },
  ].map(page => ({ ...page, lastModified: new Date() }));

  try {
    await connectDB();
    const publicFilter = {
      active: { $ne: false },
      $or: [{ status: "published" }, { status: { $exists: false } }],
    };
    const [movies, series] = await Promise.all([
      Video.find({ ...publicFilter, contentType: { $ne: "episode" } })
        .select("_id updatedAt createdAt")
        .sort({ updatedAt: -1 })
        .limit(5000)
        .lean(),
      Series.find({ active: { $ne: false }, status: { $in: ["ongoing", "completed"] } })
        .select("_id updatedAt createdAt")
        .sort({ updatedAt: -1 })
        .limit(2000)
        .lean(),
    ]);

    const moviePages = movies.map(movie => ({
      url: `${SITE_URL}/watch/${movie._id}`,
      lastModified: movie.updatedAt || movie.createdAt || new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    }));
    const seriesPages = series.map(item => ({
      url: `${SITE_URL}/series/${item._id}`,
      lastModified: item.updatedAt || item.createdAt || new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticPages, ...moviePages, ...seriesPages];
  } catch (error) {
    console.error("Dynamic sitemap generation failed:", error);
    return staticPages;
  }
}
