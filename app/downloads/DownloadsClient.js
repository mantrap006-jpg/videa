"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Trash2, PlayCircle, HardDrive, Film } from "lucide-react";
import { listOfflineMovies, removeOfflineMovie } from "@/app/lib/offline-movies";

export default function DownloadsClient() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    listOfflineMovies().then(rows => {
      if (active) setItems(rows.map(item => ({ ...item, objectUrl: URL.createObjectURL(item.blob) })));
    }).catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function remove(item) {
    try {
      await removeOfflineMovie(item.id);
      URL.revokeObjectURL(item.objectUrl);
      setItems(current => current.filter(row => row.id !== item.id));
    } catch (e) { setError(e.message); }
  }
  const totalBytes = items.reduce((sum, item) => sum + (item.blob?.size || 0), 0);
  const formatBytes = value => value > 1024 ** 3 ? (value / 1024 ** 3).toFixed(2) + " GB" : value > 1024 ** 2 ? (value / 1024 ** 2).toFixed(0) + " MB" : (value / 1024).toFixed(0) + " KB";
  return <main className="movies-page offline-downloads-page">
    <header className="movies-heading">
      <span className="movies-eyebrow"><Download size={15}/> OFFLINE COLLECTION</span>
      <h1>My <span>Downloads.</span></h1>
      <p>Movies saved in this browser are ready to play in Videa, even when you are offline.</p>
    </header>
    <div className="library-info"><HardDrive size={17}/><span>{items.length} saved {items.length === 1 ? "movie" : "movies"} · {formatBytes(totalBytes)} stored in this browser. Downloads stay on this device and browser.</span></div>
    {error && <p className="library-error" role="alert">{error}</p>}
    {loading ? <div className="movie-watch-loading">Checking offline storage…</div> : items.length ? <div className="movies-grid">
      {items.map(item => <article className="movie-card" key={item.id}>
        <div className="movie-card-info">
          <h2>{item.title}</h2>
          <small>{item.genre || "Rwandan movie"} · {formatBytes(item.blob?.size || 0)}</small>
          <video src={item.objectUrl} controls playsInline preload="metadata" style={{ width: "100%", marginTop: 12, borderRadius: 10, background: "#000" }} />
          <div className="library-card-actions">
            <Link href={"/watch/" + item.id}><PlayCircle size={14}/> Open Videa page</Link>
            <button type="button" onClick={() => remove(item)}><Trash2 size={14}/> Delete</button>
          </div>
        </div>
      </article>)}
    </div> : <section className="movies-empty"><Film size={34}/><h2>No offline movies yet</h2><p>Open a movie with an MP4 download available and select Download.</p><Link href="/videos">Explore movies</Link></section>}
  </main>;
}
