import "../movies.css";
import Video from "@/models/Video";
import Series from "@/models/Series";
import { connectDB } from "@/lib/mongodb";
import Link from "next/link";
import { Search, Film, Play, Clapperboard, Tv } from "lucide-react";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const hasFilters = Boolean(params?.q || params?.genre || params?.page);
  return {
    title: "Rwandan Movies & Kinyarwanda Series | Videa",
    description: "Explore Rwandan movies, Kinyarwanda films and series from local creators. Discover free Rwandan cinema on Videa.",
    keywords: ["Rwandan movies", "Kinyarwanda movies", "Rwandan series", "Rwanda films online", "Rwandan cinema"],
    alternates: { canonical: "/videos" },
    openGraph: {
      type: "website",
      url: "https://videapro.site/videos",
      siteName: "Videa",
      title: "Rwandan Movies & Kinyarwanda Series | Videa",
      description: "Explore Rwandan movies, Kinyarwanda films and series from local creators."
    },
    twitter: {
      card: "summary_large_image",
      title: "Rwandan Movies & Kinyarwanda Series | Videa",
      description: "Discover Rwandan cinema and Kinyarwanda stories on Videa."
    },
    robots: hasFilters
      ? { index: false, follow: true }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } }
  };
}

export default async function VideosPage({ searchParams }) {
  await connectDB();
  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q.trim().slice(0, 100) : "";
  const genre = typeof params?.genre === "string" ? params.genre.trim().slice(0, 40) : "";
  const page = Math.max(1, Math.min(Number.parseInt(params?.page || "1", 10) || 1, 10000));
  const pageSize = 24;
  const movieFilter = { active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }], contentType: { $ne: "episode" } };
  const seriesFilter = { active: { $ne: false }, status: { $in: ["ongoing", "completed"] } };
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    movieFilter.$and = [{ $or: [
      { title: { $regex: safe, $options: "i" } },
      { description: { $regex: safe, $options: "i" } },
      { channelTitle: { $regex: safe, $options: "i" } }
    ] }];
    seriesFilter.$or = [{ title: { $regex: safe, $options: "i" } }, { description: { $regex: safe, $options: "i" } }];
  }
  if (genre) { movieFilter.genre = genre; seriesFilter.genre = genre; }
  const [movies, movieTotal, series, seriesTotal, movieGenres, seriesGenres] = await Promise.all([
    Video.find(movieFilter).select("title description youtubeId genre language releaseYear channelTitle durationSeconds createdAt").sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Video.countDocuments(movieFilter),
    Series.find(seriesFilter).sort({ updatedAt: -1 }).limit(24).lean(),
    Series.countDocuments(seriesFilter),
    Video.distinct("genre", { active: { $ne: false }, contentType: { $ne: "episode" }, $or: [{ status: "published" }, { status: { $exists: false } }] }),
    Series.distinct("genre", { active: { $ne: false }, status: { $in: ["ongoing", "completed"] } })
  ]);
  const seriesCards = await Promise.all(series.map(async item => {
    const episode = await Video.findOne({ series: item._id, contentType: "episode", active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }] }).sort({ seasonNumber: 1, episodeNumber: 1 }).select("youtubeId").lean();
    const episodeCount = await Video.countDocuments({ series: item._id, contentType: "episode", active: { $ne: false }, $or: [{ status: "published" }, { status: { $exists: false } }] });
    return { ...item, posterId: episode?.youtubeId || "", episodeCount };
  }));
  const genres = [...new Set([...movieGenres, ...seriesGenres].filter(Boolean))].sort();
  const total = movieTotal + seriesTotal;
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Rwandan Movies & Kinyarwanda Series on Videa",
    description: "Explore Rwandan movies, Kinyarwanda films and series from local creators.",
    url: "https://videapro.site/videos",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: total,
      itemListElement: [
        ...seriesCards.slice(0, 12).map((item, index) => ({
          "@type": "ListItem", position: index + 1,
          item: { "@type": "TVSeries", name: item.title, url: "https://videapro.site/series/" + item._id }
        })),
        ...movies.slice(0, 12).map((item, index) => ({
          "@type": "ListItem", position: seriesCards.slice(0, 12).length + index + 1,
          item: { "@type": "Movie", name: item.title, url: "https://videapro.site/watch/" + item._id }
        }))
      ]
    }
  };
  return <main className="movies-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema).replace(/</g, "\\u003c") }} />
    <header className="movies-heading">
      <span className="movies-eyebrow"><Clapperboard size={15}/> RWANDAN CINEMA ON VIDEA</span>
      <h1>Stories worth <span>watching.</span></h1>
      <p>Discover Rwandan movies, Kinyarwanda stories and series shared by local creators. Watch free with a Videa account.</p>
      <form className="movies-search" action="/videos">
        <Search size={19}/><input name="q" defaultValue={q} placeholder="Search movies, series or creators..." aria-label="Search movies and series"/>
        {genre && <input type="hidden" name="genre" value={genre}/>}
        <button type="submit">Search</button>
      </form>
      <nav className="movies-genres" aria-label="Movie genres">
        <Link className={!genre ? "selected" : ""} href="/videos">All titles</Link>
        {genres.map(item=><Link key={item} className={genre===item?"selected":""} href={"/videos?genre="+encodeURIComponent(item)}>{item}</Link>)}
      </nav>
    </header>
    <div className="movies-results"><strong>{total.toLocaleString()}</strong> titles {q ? <>matching “{q}”</> : "available"}</div>
    {seriesCards.length > 0 && <>
      <div className="series-section-heading"><h2><Tv size={19}/> Series</h2><span>{seriesTotal} catalogues</span></div>
      <div className="movies-grid">{seriesCards.map(item=><article className="movie-card" key={String(item._id)}>
        <Link href={"/series/"+item._id} className="movie-poster">
          {item.posterId ? <img src={"https://img.youtube.com/vi/"+item.posterId+"/hqdefault.jpg"} alt={"Poster for "+item.title} loading="lazy"/> : <div className="series-poster-placeholder"><Tv size={38}/></div>}
          <span className="movie-play"><Play size={20} fill="currentColor"/></span>
          <span className="movie-free">SERIES</span>
        </Link>
        <div className="movie-card-info"><span>{item.genre || "Rwandan series"}{item.releaseYear ? " · "+item.releaseYear : ""}</span><h2><Link href={"/series/"+item._id}>{item.title}</Link></h2><p>{item.description || "Explore the episodes in this series."}</p><small>{item.episodeCount} episodes · {item.status === "completed" ? "Complete" : "Ongoing"}</small></div>
      </article>)}</div>
    </>}
    <div className="series-section-heading"><h2><Film size={19}/> Movies</h2><span>{movieTotal.toLocaleString()} movies</span></div>
    {movies.length ? <div className="movies-grid">{movies.map(movie=><article className="movie-card" key={String(movie._id)}>
      <Link href={"/watch/"+movie._id} className="movie-poster">
        <img src={"https://img.youtube.com/vi/"+movie.youtubeId+"/hqdefault.jpg"} alt={"Poster for "+movie.title} loading="lazy"/>
        <span className="movie-play"><Play size={20} fill="currentColor"/></span>
        <span className="movie-free">FREE</span>
      </Link>
      <div className="movie-card-info"><span>{movie.genre || "Rwandan film"}{movie.releaseYear ? " · "+movie.releaseYear : ""}</span><h2><Link href={"/watch/"+movie._id}>{movie.title}</Link></h2><p>{movie.description || "Discover this movie on Videa."}</p><small>{movie.language || "Kinyarwanda"}{movie.channelTitle ? " · "+movie.channelTitle : ""}</small></div>
    </article>)}</div> : seriesCards.length === 0 ? <section className="movies-empty"><Film size={34}/><h2>No movies or series found</h2><p>{q || genre ? "Try another search or genre." : "New movies and series will appear here as creators publish them."}</p></section> : null}
    {movieTotal>pageSize && <div className="movies-pagination">{page>1?<Link href={"/videos?page="+(page-1)+(q?"&q="+encodeURIComponent(q):"")+(genre?"&genre="+encodeURIComponent(genre):"")}>← Previous</Link>:<span/>}<span>Movies page {page}</span>{page*pageSize<movieTotal?<Link href={"/videos?page="+(page+1)+(q?"&q="+encodeURIComponent(q):"")+(genre?"&genre="+encodeURIComponent(genre):"")}>Next →</Link>:<span/>}</div>}
  </main>;
}
