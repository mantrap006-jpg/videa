import "../movies.css";
import Video from "@/models/Video";
import { connectDB } from "@/lib/mongodb";
import Link from "next/link";
import { Search, Film, Play, Clapperboard } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Rwandan Movies | Videa",
  description: "Discover Rwandan movies and Kinyarwanda cinema on Videa. Browse free movies and watch with a free account.",
  alternates: { canonical: "/videos" }
};

export default async function VideosPage({ searchParams }) {
  await connectDB();
  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q.trim().slice(0, 100) : "";
  const genre = typeof params?.genre === "string" ? params.genre.trim().slice(0, 40) : "";
  const page = Math.max(1, Math.min(Number.parseInt(params?.page || "1", 10) || 1, 10000));
  const pageSize = 24;
  const filter = { active: true, $or: [{ status: "published" }, { status: { $exists: false } }] };
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$and = [{ $or: [
      { title: { $regex: safe, $options: "i" } },
      { description: { $regex: safe, $options: "i" } },
      { channelTitle: { $regex: safe, $options: "i" } }
    ] }];
  }
  if (genre) filter.genre = genre;
  const [movies, total] = await Promise.all([
    Video.find(filter).select("title description youtubeId genre language releaseYear channelTitle durationSeconds createdAt").sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Video.countDocuments(filter)
  ]);
  const genres = await Video.distinct("genre", { active: true, $or: [{ status: "published" }, { status: { $exists: false } }] });
  return <main className="movies-page">
    <header className="movies-heading">
      <span className="movies-eyebrow"><Clapperboard size={15}/> RWANDAN CINEMA ON VIDEA</span>
      <h1>Stories worth <span>watching.</span></h1>
      <p>Discover Rwandan movies, Kinyarwanda stories and films shared by local creators. Watch free with a Videa account.</p>
      <form className="movies-search" action="/videos">
        <Search size={19}/><input name="q" defaultValue={q} placeholder="Search movies, stories or creators..." aria-label="Search movies"/>
        {genre && <input type="hidden" name="genre" value={genre}/>}
        <button type="submit">Search</button>
      </form>
      <nav className="movies-genres" aria-label="Movie genres">
        <Link className={!genre ? "selected" : ""} href="/videos">All movies</Link>
        {genres.filter(Boolean).sort().map(item=><Link key={item} className={genre===item?"selected":""} href={"/videos?genre="+encodeURIComponent(item)}>{item}</Link>)}
      </nav>
    </header>
    <div className="movies-results"><strong>{total.toLocaleString()}</strong> movies {q ? <>matching “{q}”</> : "available"}</div>
    {movies.length ? <div className="movies-grid">{movies.map(movie=><article className="movie-card" key={String(movie._id)}>
      <Link href={"/watch/"+movie._id} className="movie-poster">
        <img src={"https://img.youtube.com/vi/"+movie.youtubeId+"/hqdefault.jpg"} alt={"Poster for "+movie.title} loading="lazy"/>
        <span className="movie-play"><Play size={20} fill="currentColor"/></span>
        <span className="movie-free">FREE</span>
      </Link>
      <div className="movie-card-info"><span>{movie.genre || "Rwandan film"}{movie.releaseYear ? " · "+movie.releaseYear : ""}</span><h2><Link href={"/watch/"+movie._id}>{movie.title}</Link></h2><p>{movie.description || "Discover this movie on Videa."}</p><small>{movie.language || "Kinyarwanda"}{movie.channelTitle ? " · "+movie.channelTitle : ""}</small></div>
    </article>)}</div> : <section className="movies-empty"><Film size={34}/><h2>No movies found</h2><p>{q || genre ? "Try another search or genre." : "New Rwandan movies will appear here after creator submission and content review."}</p></section>}
    {total>pageSize && <div className="movies-pagination">{page>1?<Link href={"/videos?page="+(page-1)+(q?"&q="+encodeURIComponent(q):"")+(genre?"&genre="+encodeURIComponent(genre):"")}>← Previous</Link>:<span/>}<span>Page {page}</span>{page*pageSize<total?<Link href={"/videos?page="+(page+1)+(q?"&q="+encodeURIComponent(q):"")+(genre?"&genre="+encodeURIComponent(genre):"")}>Next →</Link>:<span/>}</div>}
  </main>;
}
