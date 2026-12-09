import mongoose from "mongoose";
import { notFound } from "next/navigation";
import Video from "@/models/Video";
import Series from "@/models/Series";
import { connectDB } from "@/lib/mongodb";
import WatchMovieClient from "./WatchMovieClient";

export const dynamic = "force-dynamic";

async function getPublicMovie(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDB();
  return Video.findOne({
    _id: id,
    active: { $ne: false },
    $or: [{ status: "published" }, { status: { $exists: false } }],
  }).select("title description youtubeId genre language releaseYear durationSeconds createdAt updatedAt contentType series seasonNumber episodeNumber episodeTitle").lean();
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const movie = await getPublicMovie(id);
    if (!movie) return { title: "Movie not found | Videa", robots: { index: false, follow: true } };
    const isEpisode = movie.contentType === "episode";
    const pageTitle = isEpisode
      ? `${movie.episodeTitle || movie.title} — Rwandan Series Episode | Videa`
      : `${movie.title} — Rwandan Movie | Videa`;
    const description = (movie.description || `Watch ${movie.title}, a ${movie.language || "Kinyarwanda"} ${isEpisode ? "series episode" : "Rwandan movie"} on Videa. Discover Rwandan cinema and local stories.`).replace(/\\s+/g, " ").slice(0, 300);
    const image = `https://img.youtube.com/vi/${movie.youtubeId}/hqdefault.jpg`;
    return {
      title: pageTitle,
      description,
      keywords: [movie.title, "Rwandan movies", "Kinyarwanda films", "Rwandan cinema", movie.genre, movie.language].filter(Boolean),
      alternates: { canonical: `/watch/${id}` },
      openGraph: { type: "video.movie", url: `https://videapro.site/watch/${id}`, title: pageTitle, description, siteName: "Videa", images: [{ url: image, width: 480, height: 360, alt: `${movie.title} poster` }] },
      twitter: { card: "summary_large_image", title: pageTitle, description, images: [image] },
      robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-video-preview": -1 } },
    };
  } catch {
    return { title: "Rwandan Movies | Videa" };
  }
}

export default async function WatchMoviePage({ params }) {
  const { id } = await params;
  const movie = await getPublicMovie(id);
  if (!movie) notFound();
  const isEpisode = movie.contentType === "episode";
  const name = movie.episodeTitle || movie.title;
  const description = movie.description || `Watch ${name} on Videa.`;
  const thumbnail = `https://img.youtube.com/vi/${movie.youtubeId}/hqdefault.jpg`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name,
    description,
    thumbnailUrl: [thumbnail],
    uploadDate: (movie.createdAt || movie.updatedAt || new Date()).toISOString(),
    duration: movie.durationSeconds > 0 ? `PT${Math.floor(movie.durationSeconds / 3600)}H${Math.floor((movie.durationSeconds % 3600) / 60)}M${movie.durationSeconds % 60}S` : undefined,
    embedUrl: `https://www.youtube-nocookie.com/embed/${movie.youtubeId}`,
    url: `https://videapro.site/watch/${id}`,
    inLanguage: movie.language || "Kinyarwanda",
    genre: movie.genre,
    publisher: { "@type": "Organization", name: "Videa", url: "https://videapro.site/" },
    isFamilyFriendly: true,
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <div className="sr-only"><h1>{name}</h1><p>{description}</p><p>{movie.genre} · {movie.language} · {isEpisode ? "Rwandan series episode" : "Rwandan movie"}</p></div>
    <WatchMovieClient />
  </>;
}
