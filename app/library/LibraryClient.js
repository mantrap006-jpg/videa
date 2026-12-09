"use client";

import "../movies.css";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Clapperboard, Film, Play, Trash2 } from "lucide-react";

export default function LibraryClient() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/library", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (response.status === 401) {
          window.location.href = "/auth?mode=login&next=%2Flibrary";
          return;
        }
        if (!response.ok) throw new Error(data.error || "Could not load your library.");
        if (!cancelled) setItems(data.items || []);
      })
      .catch(error => { if (!cancelled) setError(error.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function remove(id) {
    setRemoving(id);
    try {
      const response = await fetch("/api/library", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: id })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove this title.");
      setItems(current => current.filter(item => item.id !== id));
    } catch (error) { setError(error.message); }
    finally { setRemoving(""); }
  }

  return <main className="movies-page library-page">
    <header className="movies-heading">
      <span className="movies-eyebrow"><Bookmark size={15}/> YOUR PERSONAL COLLECTION</span>
      <h1>My <span>Library.</span></h1>
      <p>Keep your favourite Videa movies and episodes together. Your saved titles stay linked to your account, so you can return to them in your browser.</p>
    </header>
    <div className="library-info"><Clapperboard size={17}/><span>Saved titles are available to stream online in Videa. YouTube videos are not stored for offline playback.</span></div>
    {error && <p className="library-error" role="alert">{error}</p>}
    {loading ? <div className="movie-watch-loading">Loading your library…</div> :
      items.length ? <><div className="movies-results"><strong>{items.length}</strong> saved {items.length === 1 ? "title" : "titles"}</div>
        <div className="movies-grid">{items.map(item=><article className="movie-card" key={item.id}>
          <Link href={"/watch/"+item.id} className="movie-poster">
            <img src={item.thumbnail} alt={"Poster for "+item.title} loading="lazy"/>
            <span className="movie-play"><Play size={20} fill="currentColor"/></span>
            <span className="movie-free">SAVED</span>
          </Link>
          <div className="movie-card-info">
            <span>{item.genre}{item.releaseYear ? " · "+item.releaseYear : ""}</span>
            <h2><Link href={"/watch/"+item.id}>{item.title}</Link></h2>
            <p>{item.description || "Watch this title on Videa."}</p>
            <div className="library-card-actions">
              <Link href={"/watch/"+item.id}><Play size={14} fill="currentColor"/> Watch</Link>
              <button type="button" onClick={()=>remove(item.id)} disabled={removing===item.id}><Trash2 size={14}/>{removing===item.id ? "Removing…" : "Remove"}</button>
            </div>
          </div>
        </article>)}</div>
      </> : <section className="movies-empty"><Film size={34}/><h2>Your library is empty</h2><p>Save movies and series episodes while browsing Videa. They will appear here.</p><Link href="/videos">Explore movies</Link></section>
    }
  </main>;
}
