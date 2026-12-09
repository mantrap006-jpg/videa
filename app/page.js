import "./home-mobile-first.css";
import "./movies.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import User from "@/models/User";
import Video from "@/models/Video";
import Series from "@/models/Series";
import { connectDB } from "@/lib/mongodb";
import { ArrowRight, Clapperboard, Play, Search, ShieldCheck, Users, Film, Tv } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Videa — Watch Rwandan Movies for Free",
  description: "Discover Rwandan movies, Kinyarwanda films and stories from local creators. Join Videa for free and watch movies on YouTube.",
  keywords: ["Rwandan movies", "Rwanda films", "Kinyarwanda movies", "Rwandan cinema", "free movies Rwanda", "Videa"],
  alternates: { canonical: "/" },
  openGraph: { title: "Videa — Watch Rwandan Movies for Free", description: "Discover Rwandan cinema and watch movies for free with a Videa account.", url: "https://videapro.site/", siteName: "Videa", type: "website" },
  twitter: { card: "summary_large_image", title: "Videa — Rwandan Movies", description: "Discover Rwandan movies and Kinyarwanda cinema on Videa." }
};

export default async function HomePage() {
  try {
    const token = (await cookies()).get("videa_token")?.value;
    if (token && process.env.JWT_SECRET) {
      const session = jwt.verify(token, process.env.JWT_SECRET);
      if (session?.sub) {
        await connectDB();
        const user = await User.findById(session.sub).select("role").lean();
        if (user?.role === "admin") redirect("/admin");
        if (user?.role === "creator") redirect("/creator");
        if (user) redirect("/videos");
      }
    }
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
  }

  let movies = [];
  let seriesCatalogues = [];
  try {
    await connectDB();
    // Older submissions may not have every newer field. Treat anything not explicitly removed/rejected as visible; creator submissions are auto-published.
    [movies, seriesCatalogues] = await Promise.all([
      Video.find({ active: { $ne: false },  $or: [{ status: "published" }, { status: { $exists: false } }], contentType: { $ne: "episode" } })
        .select("title description youtubeId genre releaseYear language")
        .sort({ createdAt: -1 }).limit(8).lean(),
      Series.find({ active: { $ne: false }, status: { $in: ["ongoing", "completed"] } })
        .sort({ updatedAt: -1 }).limit(8).lean()
    ]);
    seriesCatalogues = await Promise.all(seriesCatalogues.map(async item => {
      const firstEpisode = await Video.findOne({ series: item._id, contentType: "episode", active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }] })
        .sort({ seasonNumber: 1, episodeNumber: 1, createdAt: 1 }).select("youtubeId").lean();
      const episodeCount = await Video.countDocuments({ series: item._id, contentType: "episode", active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }] });
      return { ...item, _id: String(item._id), posterId: firstEpisode?.youtubeId || "", episodeCount };
    }));
  } catch (error) { console.error("Homepage catalogue query failed:", error); }

  return <main className="movies-home">
    <section className="movies-home-hero">
      <div className="movies-home-copy">
        <span className="movies-eyebrow"><Clapperboard size={15}/> RWANDAN STORIES. ONE HOME.</span>
        <h1>Discover the stories of <span>Rwanda.</span></h1>
        <p>Explore Rwandan movies, Kinyarwanda films and stories from local creators. Join Videa and enjoy movies for free.</p>
        <div className="movies-home-actions"><Link className="movies-primary-cta" href="/videos"><Play size={17} fill="currentColor"/> Explore movies</Link><Link className="movies-secondary-cta" href="/auth?mode=signup">Join Videa <ArrowRight size={16}/></Link></div>
        <div className="movies-home-trust"><ShieldCheck size={15}/> Free viewing for registered members · YouTube-powered playback</div>
      </div>
      <div className="movies-home-art" aria-label="Videa Rwandan cinema showcase">
        <div className="movies-art-glow"/>
        <div className="movies-art-orbit movies-art-orbit-one"/>
        <div className="movies-art-orbit movies-art-orbit-two"/>
        <div className="movies-art-backdrop"><span>RWANDA</span><small>MADE OF STORIES</small></div>
        {seriesCatalogues[1]?.posterId ? <div className="movies-art-poster movies-art-poster-left"><img src={"https://img.youtube.com/vi/"+seriesCatalogues[1].posterId+"/hqdefault.jpg"} alt="" loading="lazy"/><span>{seriesCatalogues[1].title}</span></div> : null}
        <div className="movies-art-feature">
          {seriesCatalogues[0]?.posterId ? <img src={"https://img.youtube.com/vi/"+seriesCatalogues[0].posterId+"/hqdefault.jpg"} alt={"Poster for "+seriesCatalogues[0].title} loading="lazy"/> : <div className="movies-art-feature-fallback"><Clapperboard size={54}/><strong>VIDEA ORIGINALS</strong><span>Rwandan series</span></div>}
          <div className="movies-art-feature-shade"/>
          <div className="movies-art-feature-copy"><span><i/> FEATURED SERIES ON VIDEA</span><strong>{seriesCatalogues[0]?.title || "Discover Rwandan series"}</strong><small>{seriesCatalogues[0] ? seriesCatalogues[0].episodeCount+" EPISODES · "+(seriesCatalogues[0].status === "completed" ? "COMPLETE" : "ONGOING") : "RWANDAN STORIES · FREE TO WATCH"}</small></div>
          <div className="movies-art-play"><Play size={20} fill="currentColor"/></div>
        </div>
        {seriesCatalogues[2]?.posterId ? <div className="movies-art-poster movies-art-poster-right"><img src={"https://img.youtube.com/vi/"+seriesCatalogues[2].posterId+"/hqdefault.jpg"} alt="" loading="lazy"/><span>{seriesCatalogues[2].title}</span></div> : null}
        <div className="movies-art-tag"><Film size={15}/> Rwandan Cinema</div>
      </div>
    </section>
    <section className="movies-home-benefits">
      <div><Play size={19}/><span><strong>Watch for free</strong><small>No viewer subscription required</small></span></div>
      <div><Users size={19}/><span><strong>Local creators</strong><small>Discover stories from Rwanda</small></span></div>
      <div><Search size={19}/><span><strong>Easy discovery</strong><small>Find movies by title and genre</small></span></div>
    </section>
    {seriesCatalogues.length > 0 && <section className="movies-home-library">
      <div className="movies-home-section-heading"><div><span className="movies-eyebrow">FOLLOW THE STORY</span><h2>Series catalogues</h2><p>Explore each series and choose an episode inside.</p></div><Link href="/videos">Browse all <ArrowRight size={15}/></Link></div>
      <div className="movies-grid">{seriesCatalogues.map(item=><article className="movie-card" key={item._id}>
        <Link href={"/series/"+item._id} className="movie-poster">
          {item.posterId ? <img src={"https://img.youtube.com/vi/"+item.posterId+"/hqdefault.jpg"} alt={"Poster for "+item.title} loading="lazy"/> : <div className="series-poster-placeholder"><Tv size={38}/></div>}
          <span className="movie-play"><Play size={20} fill="currentColor"/></span><span className="movie-free">SERIES</span>
        </Link>
        <div className="movie-card-info"><span>{item.genre || "Rwandan series"}{item.releaseYear ? " · "+item.releaseYear : ""}</span><h2><Link href={"/series/"+item._id}>{item.title}</Link></h2><p>{item.description || "Explore the episodes in this series."}</p><small>{item.episodeCount} episodes · {item.status === "completed" ? "Complete" : "Ongoing"}</small></div>
      </article>)}</div>
    </section>}
    {movies.length > 0 && <section className="movies-home-library">
      <div className="movies-home-section-heading"><div><span className="movies-eyebrow">THE VIDEA COLLECTION</span><h2>Recently added movies</h2><p>Discover the latest movies published on Videa.</p></div><Link href="/videos">Browse all <ArrowRight size={15}/></Link></div>
      <div className="movies-grid">{movies.map(movie=><article className="movie-card" key={String(movie._id)}><Link href={"/watch/"+movie._id} className="movie-poster"><img src={"https://img.youtube.com/vi/"+movie.youtubeId+"/hqdefault.jpg"} alt={"Poster for "+movie.title} loading="lazy"/><span className="movie-play"><Play size={20} fill="currentColor"/></span><span className="movie-free">FREE</span></Link><div className="movie-card-info"><span>{movie.genre || "Rwandan film"}{movie.releaseYear ? " · "+movie.releaseYear : ""}</span><h2><Link href={"/watch/"+movie._id}>{movie.title}</Link></h2><p>{movie.description || "Watch this movie on Videa."}</p><small>{movie.language || "Kinyarwanda"}</small></div></article>)}</div>
    </section>}
    <section className="movies-home-creator"><div><span className="movies-eyebrow">FOR RWANDAN FILMMAKERS</span><h2>Have a movie to share?</h2><p>Join Videa as a creator and publish authorized YouTube movies for viewers to discover. Creator accounts are free.</p></div><Link href="/auth?mode=signup">Become a creator <ArrowRight size={16}/></Link></section>
    <footer className="movies-home-footer">© 2026 Videa · Rwandan cinema for everyone <span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link></span></footer>
  </main>;
}
