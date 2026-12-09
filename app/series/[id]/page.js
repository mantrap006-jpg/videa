import "../../movies.css";
import "../series-page.css";
import mongoose from "mongoose";
import Link from "next/link";
import { notFound } from "next/navigation";
import Series from "@/models/Series";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import { ArrowLeft, Clapperboard, Play } from "lucide-react";

export const dynamic = "force-dynamic";

async function getPublicSeries(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDB();
  return Series.findOne({ _id: id, active: { $ne: false }, status: { $in: ["ongoing", "completed"] } }).lean();
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const series = await getPublicSeries(id);
    if (!series) return { title: "Series not found | Videa", robots: { index: false, follow: true } };
    const title = `${series.title} — Rwandan Series | Videa`;
    const description = (series.description || `Watch ${series.title}, a ${series.language || "Kinyarwanda"} series on Videa. Discover Rwandan stories and episodes for free.`).slice(0, 300);
    const episode = await Video.findOne({ series: series._id, contentType: "episode", active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }] }).sort({ seasonNumber: 1, episodeNumber: 1 }).select("youtubeId").lean();
    const image = episode?.youtubeId ? `https://img.youtube.com/vi/${episode.youtubeId}/hqdefault.jpg` : undefined;
    return {
      title,
      description,
      keywords: [series.title, "Rwandan series", "Kinyarwanda series", "Rwandan movies", series.genre, series.language].filter(Boolean),
      alternates: { canonical: `/series/${id}` },
      openGraph: { type: "video.tv_show", url: `https://videapro.site/series/${id}`, title, description, siteName: "Videa", images: image ? [{ url: image, width: 480, height: 360, alt: `${series.title} poster` }] : [] },
      twitter: { card: "summary_large_image", title, description, images: image ? [image] : [] },
      robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    };
  } catch {
    return { title: "Rwandan Series | Videa" };
  }
}

export default async function SeriesPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();
  await connectDB();
  const series = await Series.findOne({ _id: id, active: { $ne: false }, status: { $in: ["ongoing", "completed"] } }).lean();
  if (!series) notFound();
  const episodes = await Video.find({ series: series._id, contentType: "episode", active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }] }).sort({ seasonNumber: 1, episodeNumber: 1, createdAt: 1 }).select("title description youtubeId seasonNumber episodeNumber episodeTitle durationSeconds").lean();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: series.title,
    description: series.description || `Watch ${series.title} on Videa.`,
    genre: series.genre,
    inLanguage: series.language || "Kinyarwanda",
    url: `https://videapro.site/series/${id}`,
    numberOfEpisodes: episodes.length,
    image: episodes[0]?.youtubeId ? `https://img.youtube.com/vi/${episodes[0].youtubeId}/hqdefault.jpg` : undefined,
      productionCompany: { "@type": "Organization", name: "Videa", url: "https://videapro.site/" },
  };
  return <main className="movies-page series-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <Link href="/videos" className="movie-back"><ArrowLeft size={17}/> All movies and series</Link>
    <header className="series-page-heading">
      <span className="movies-eyebrow"><Clapperboard size={14}/> VIDEA SERIES</span>
      <h1>{series.title}</h1>
      <p>{series.description || "Watch every episode of this series on Videa."}</p>
      <div className="movie-watch-meta">{series.genre} · {series.language}{series.releaseYear ? " · "+series.releaseYear : ""} · {series.status === "completed" ? "Complete series" : "Ongoing series"}</div>
    </header>
    <div className="series-episode-heading"><h2>Episodes</h2><span>{episodes.length} episodes</span></div>
    {episodes.length ? <div className="movies-grid">{episodes.map(episode=><article className="movie-card" key={String(episode._id)}>
      <Link href={"/watch/"+episode._id} className="movie-poster"><img src={"https://img.youtube.com/vi/"+episode.youtubeId+"/hqdefault.jpg"} alt={episode.episodeTitle || episode.title} loading="lazy"/><span className="movie-play"><Play size={20} fill="currentColor"/></span><span className="movie-free">S{episode.seasonNumber} · E{episode.episodeNumber}</span></Link>
      <div className="movie-card-info"><span>Season {episode.seasonNumber} · Episode {episode.episodeNumber}</span><h2><Link href={"/watch/"+episode._id}>{episode.episodeTitle || episode.title}</Link></h2><p>{episode.description || "Watch this episode on Videa."}</p></div>
    </article>)}</div> : <section className="movies-empty"><Clapperboard size={34}/><h2>Episodes coming soon</h2><p>The creator has created this series catalogue and will add episodes soon.</p></section>}
  </main>;
}
