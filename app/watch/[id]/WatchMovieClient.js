"use client";

import "../../movies.css";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import CommentsSection from "./CommentsSection";
import { getOfflineMovie, saveOfflineMovie } from "@/app/lib/offline-movies";
import { ArrowLeft, Bookmark, BookmarkCheck, Clapperboard, Play, Download, CheckCircle2 } from "lucide-react";

export default function WatchMovieClient() {
  const { id } = useParams();
  const router = useRouter();
  const [movie, setMovie] = useState(null);
  const [relatedEpisodes, setRelatedEpisodes] = useState([]);
  const [relatedMovies, setRelatedMovies] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [offlineUrl, setOfflineUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/videos/"+encodeURIComponent(id), { cache: "no-store" });
        const data = await response.json();
        if (response.status === 401) {
          const next = encodeURIComponent(window.location.pathname);
          router.replace("/auth?mode=login&next="+next);
          return;
        }
        if (!response.ok) throw new Error(data.error || "Movie unavailable.");
        if (!cancelled) setMovie(data.movie);
      } catch (e) { if (!cancelled) setError(e.message); }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [id, router]);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    getOfflineMovie(id).then(item => {
      if (!cancelled && item?.blob) {
        objectUrl = URL.createObjectURL(item.blob);
        setOfflineUrl(objectUrl);
        setDownloaded(true);
      }
    }).catch(() => {});
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id]);

  async function downloadForOffline() {
    if (!movie?.hasOfflineFile) return;
    setDownloading(true); setDownloadError("");
    try {
      const response = await fetch("/api/videos/" + encodeURIComponent(id) + "/stream", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not download this movie. Please try again.");
      const blob = await response.blob();
      await saveOfflineMovie({ id, title: movie.title, genre: movie.genre, thumbnail: "https://img.youtube.com/vi/" + movie.youtubeId + "/hqdefault.jpg" }, blob);
      setDownloaded(true);
      setOfflineUrl(URL.createObjectURL(blob));
    } catch (e) { setDownloadError(e.message); }
    finally { setDownloading(false); }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/library", { cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!cancelled && data) setIsSaved((data.items || []).some(item => item.id === id)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [id]);

  async function toggleSaved() {
    setSaving(true);
    setSaveError("");
    try {
      const response = await fetch("/api/library", {
        method: isSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: id })
      });
      const data = await response.json();
      if (response.status === 401) {
        window.location.href = "/auth?mode=login&next=" + encodeURIComponent(window.location.pathname);
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not update your library.");
      setIsSaved(Boolean(data.saved));
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/watch-playlist?current="+encodeURIComponent(id), { cache: "no-store" })
      .then(r=>r.ok?r.json():Promise.reject(new Error("Unavailable")))
      .then(data=>{
        if (!cancelled) {
          setRelatedEpisodes(data.episodes || []);
          setRelatedMovies((data.movies || []).filter(item=>item._id!==id));
        }
      })
      .catch(()=>{});
    return ()=>{cancelled=true;};
  }, [id]);

  if (loading) return <main className="movie-watch-page"><div className="movie-watch-loading">Loading movie…</div></main>;
  if (error || !movie) return <main className="movie-watch-page"><Link href="/videos" className="movie-back"><ArrowLeft size={17}/> Back to movies</Link><div className="movies-empty"><Clapperboard size={34}/><h2>Movie unavailable</h2><p>{error || "This movie could not be found."}</p><Link href="/videos">Browse movies</Link></div></main>;

  const description = movie.description || "Enjoy this movie on Videa.";
  const isEpisode = movie.contentType === "episode";
  return <main className="movie-watch-page">
    <Link href="/videos" className="movie-back"><ArrowLeft size={17}/> All movies</Link>
    <div className="movie-watch-layout">
      <section className="movie-watch-main">
        <div className="movie-player-shell">
          {movie.hasOfflineFile ? <video src={offlineUrl || ("/api/videos/"+encodeURIComponent(id)+"/stream")} controls playsInline preload="metadata" /> : <iframe
            src={"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(movie.youtubeId)+"?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1"}
            title={movie.title+" — watch on Videa"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />}
        </div>
        <div className="movie-watch-title-row"><div><span className="movies-eyebrow"><Clapperboard size={14}/> {isEpisode ? "VIDEA SERIES EPISODE" : "VIDEA MOVIE"}</span><h1>{movie.title}</h1><div className="movie-watch-meta">{movie.genre} · {movie.language}{movie.releaseYear ? " · "+movie.releaseYear : ""}{movie.channelTitle ? " · "+movie.channelTitle : ""}{isEpisode && movie.series ? " · Season "+movie.seasonNumber+" · Episode "+movie.episodeNumber : ""}</div>{movie.series && <Link className="movie-back" href={"/series/"+movie.series.id}>View {movie.series.title} episodes</Link>}</div><div className="movie-watch-actions"><button type="button" className={"movie-save-button"+(isSaved?" is-saved":"")} onClick={toggleSaved} disabled={saving}>{isSaved?<BookmarkCheck size={15}/>:<Bookmark size={15}/>} {saving?"Saving…":isSaved?"Saved":"Save"}</button>{movie.hasOfflineFile && <button type="button" className={"movie-save-button"+(downloaded?" is-saved":"")} onClick={downloadForOffline} disabled={downloading}>{downloaded?<CheckCircle2 size={15}/>:<Download size={15}/>} {downloading?"Downloading…":downloaded?"Downloaded":"Download"}</button>}<span className="movie-free movie-free-large">FREE</span></div>
        {saveError && <p className="library-error" role="alert">{saveError}</p>}{downloadError && <p className="library-error" role="alert">{downloadError}</p>}</div>
        {saveError && <p className="library-error" role="alert">{saveError}</p>}
        <div className="movie-description"><p className={expanded?"":"movie-description-clamped"}>{description}</p>{description.length>220&&<button type="button" onClick={()=>setExpanded(v=>!v)}>{expanded?"Show less":"Read more"}</button>}</div>
        <div className="movie-free-note"><Play size={16}/> {movie.hasOfflineFile ? (offlineUrl ? "Playing your saved offline copy in Videa." : "This movie is hosted securely by Videa and can be saved for offline playback.") : "Playback is provided by YouTube. Offline downloads are unavailable for YouTube-only titles."}</div>
        <CommentsSection videoId={id} />
      </section>
      <aside className="movie-watch-recommendations">
        {isEpisode && <section className="movie-related"><div className="movie-related-heading"><h2>More episodes</h2><Link href={movie.series ? "/series/"+movie.series.id : "/videos"}>See all</Link></div>
          {relatedEpisodes.length ? relatedEpisodes.map(item=><Link href={"/watch/"+item._id} className="movie-related-item" key={item._id}><img src={item.thumbnail} alt=""/><span><strong>{item.title}</strong><small>{"S"+String(item.seasonNumber || 1).padStart(2,"0")+" · EP"+String(item.episodeNumber || 1).padStart(2,"0")}</small></span></Link>) : <p className="movie-related-empty">No other published episodes yet.</p>}
        </section>}
        <section className="movie-related"><div className="movie-related-heading"><h2>More movies</h2><Link href="/videos">See all</Link></div>
          {relatedMovies.length ? relatedMovies.map(item=><Link href={"/watch/"+item._id} className="movie-related-item" key={item._id}><img src={item.thumbnail} alt=""/><span><strong>{item.title}</strong><small>{item.genre+" · "+item.channelTitle}</small></span></Link>) : <p className="movie-related-empty">More movies will appear here.</p>}
        </section>
      </aside>
    </div>
  </main>;
}
