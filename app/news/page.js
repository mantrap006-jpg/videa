import Link from "next/link";
import "../news.css";
import Video from "@/models/Video";
import Series from "@/models/Series";
import Announcement from "@/models/Announcement";
import { connectDB } from "@/lib/mongodb";
import { Bell, CalendarDays, Clapperboard, Film, Megaphone, Play, Tv, Wrench } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "News & Latest Updates | Videa",
  description: "See the latest Rwandan movies, new series episodes and official Videa announcements.",
  alternates: { canonical: "/news" }
};

const categoryLabels = {
  announcement: "Announcement",
  "platform-update": "Platform update",
  maintenance: "Maintenance"
};

export default async function NewsPage() {
  await connectDB();
  const publishedMovieFilter = {
    active: true,
    status: "published",
    $or: [{ contentType: "movie" }, { contentType: { $exists: false } }]
  };
  const publishedEpisodeFilter = { active: true, status: "published", contentType: "episode" };
  const [movies, episodes, series, announcements] = await Promise.all([
    Video.find(publishedMovieFilter).select("title description youtubeId genre language createdAt").sort({ createdAt: -1 }).limit(30).lean(),
    Video.find(publishedEpisodeFilter).select("title description youtubeId series seasonNumber episodeNumber createdAt").populate("series", "title").sort({ createdAt: -1 }).limit(20).lean(),
    Series.find({ active: true, status: { $in: ["ongoing", "completed"] } }).select("title description genre status createdAt").sort({ createdAt: -1 }).limit(12).lean(),
    Announcement.find({ status: "published" }).sort({ publishedAt: -1, createdAt: -1 }).limit(30).lean()
  ]);
  const feed = [
    ...movies.map(item => ({ kind: "movie", date: item.createdAt, item })),
    ...episodes.map(item => ({ kind: "episode", date: item.createdAt, item })),
    ...announcements.map(item => ({ kind: "announcement", date: item.publishedAt || item.createdAt, item }))
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  return <main className="news-page">
    <header className="news-hero">
      <span className="news-eyebrow"><Bell size={14}/> THE LATEST FROM VIDEA</span>
      <h1>News & <span>Updates</span></h1>
      <p>Discover the newest movies and episodes from Rwandan creators, plus official announcements from the Videa team.</p>
      <div className="news-hero-stats">
        <span><Film size={15}/>{movies.length} recent movies</span>
        <span><Tv size={15}/>{episodes.length} new episodes</span>
        <span><Megaphone size={15}/>{announcements.length} announcements</span>
      </div>
    </header>

    <div className="news-layout">
      <section className="news-feed">
        <div className="news-section-heading"><div><span className="news-kicker">WHAT'S HAPPENING</span><h2>Latest stories</h2></div><span className="news-count">{feed.length} updates</span></div>
        {feed.length ? <div className="news-feed-list">{feed.map(({kind, date, item}) => {
          if (kind === "announcement") {
            const Icon = item.category === "maintenance" ? Wrench : Megaphone;
            return <article className="news-announcement-card" key={"announcement-"+item._id}>
              <div className="news-announcement-icon"><Icon size={20}/></div>
              <div className="news-card-content">
                <div className="news-card-meta"><span className={"news-tag news-tag-"+item.category}>{categoryLabels[item.category] || "Announcement"}</span><time dateTime={new Date(date).toISOString()}><CalendarDays size={13}/>{new Date(date).toLocaleDateString("en",{day:"numeric",month:"short",year:"numeric"})}</time></div>
                <h3>{item.title}</h3><p className="news-announcement-body">{item.body}</p>
                <span className="news-byline">Videa Team</span>
              </div>
            </article>;
          }
          const isEpisode = kind === "episode";
          const href = isEpisode ? "/watch/"+item._id : "/watch/"+item._id;
          const title = isEpisode ? (item.title || item.episodeTitle || "New episode") : item.title;
          return <article className="news-movie-card" key={kind+"-"+item._id}>
            <Link href={href} className="news-thumb" aria-label={"Watch "+title}>
              <img src={"https://img.youtube.com/vi/"+item.youtubeId+"/hqdefault.jpg"} alt="" loading="lazy"/>
              <span className="news-play"><Play size={18} fill="currentColor"/></span>
              <span className="news-thumb-label">{isEpisode ? "NEW EPISODE" : "NEW MOVIE"}</span>
            </Link>
            <div className="news-card-content">
              <div className="news-card-meta"><span className="news-tag news-tag-movie">{isEpisode ? "Series episode" : "Movie release"}</span><time dateTime={new Date(date).toISOString()}><CalendarDays size={13}/>{new Date(date).toLocaleDateString("en",{day:"numeric",month:"short",year:"numeric"})}</time></div>
              <h3><Link href={href}>{title}</Link></h3>
              {isEpisode && <p className="news-series-name">{item.series?.title || "New series episode"}{item.seasonNumber ? " · S"+String(item.seasonNumber).padStart(2,"0") : ""}{item.episodeNumber ? " · EP"+String(item.episodeNumber).padStart(2,"0") : ""}</p>}
              <p>{item.description || (isEpisode ? "A new episode is now available to watch on Videa." : "A new Rwandan movie is now available to watch on Videa.")}</p>
              <Link className="news-watch-link" href={href}>Watch on Videa <span>→</span></Link>
            </div>
          </article>;
        })}</div> : <div className="news-empty"><Megaphone size={28}/><h3>No news just yet</h3><p>New movie releases and official announcements will appear here.</p><Link href="/videos">Explore movies</Link></div>}
      </section>

      <aside className="news-sidebar">
        <section className="news-side-card"><span className="news-kicker">FRESH ON VIDEA</span><h2>Recently added</h2>
          {movies.slice(0,5).map(movie=><Link className="news-mini-movie" href={"/watch/"+movie._id} key={String(movie._id)}>
            <img src={"https://img.youtube.com/vi/"+movie.youtubeId+"/mqdefault.jpg"} alt="" loading="lazy"/>
            <span><strong>{movie.title}</strong><small>{movie.genre || "Rwandan movie"}</small></span>
          </Link>)}
          {!movies.length && <p className="news-muted">New movies will show up here.</p>}
          <Link className="news-side-link" href="/videos">Browse all movies <span>→</span></Link>
        </section>
        <section className="news-side-card news-series-side"><span className="news-kicker">NEW CATALOGUES</span><h2>Series updates</h2>
          {series.slice(0,5).map(item=><Link className="news-series-link" href={"/series/"+item._id} key={String(item._id)}><span className="news-series-icon"><Clapperboard size={16}/></span><span><strong>{item.title}</strong><small>{item.status === "completed" ? "Completed series" : "Ongoing series"}</small></span></Link>)}
          {!series.length && <p className="news-muted">New series will show up here.</p>}
        </section>
      </aside>
    </div>
  </main>;
}
