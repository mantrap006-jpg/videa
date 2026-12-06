"use client";

import { useEffect, useState } from "react";
import { Check, X, Film, RefreshCw, ExternalLink } from "lucide-react";

const filters = ["pending", "published", "rejected", "removed"];

export default function AdminMovies() {
  const [status, setStatus] = useState("pending");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function load(nextStatus = status) {
    setLoading(true); setNotice("");
    try {
      const response = await fetch("/api/admin/movie-moderation?status="+nextStatus, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load movie submissions.");
      setMovies(data.movies || []);
    } catch (error) { setNotice(error.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(status); }, [status]);

  async function moderate(movieId, nextStatus) {
    const note = nextStatus === "rejected" ? window.prompt("Reason for rejection (shown to creator):") : "";
    if (nextStatus === "rejected" && note === null) return;
    setBusy(movieId); setNotice("");
    try {
      const response = await fetch("/api/admin/movie-moderation", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId, status: nextStatus, note: note || "" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update movie.");
      setNotice(data.message || "Movie status updated.");
      await load(status);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(""); }
  }

  return <section className="admin-movies card" id="admin-movies">
    <header className="admin-movies-head"><div><span className="eyebrow"><Film size={14}/> VIDEA CONTENT</span><h2>Movie moderation</h2><p>Review creator-submitted YouTube movies before they appear in the public catalogue.</p></div><button type="button" className="button button-secondary" onClick={()=>load(status)} disabled={loading}><RefreshCw size={15}/> Refresh</button></header>
    <nav className="admin-movies-tabs" aria-label="Submission status">{filters.map(item=><button type="button" key={item} className={status===item?"active":""} onClick={()=>setStatus(item)}>{item[0].toUpperCase()+item.slice(1)}</button>)}</nav>
    {notice && <p className="admin-movies-notice" role="status">{notice}</p>}
    {loading ? <p className="muted">Loading submissions…</p> : movies.length===0 ? <div className="admin-movies-empty">No {status} movie submissions.</div> : <div className="admin-movies-list">{movies.map(movie=><article className="admin-movie-row" key={movie._id}>
      <img src={"https://img.youtube.com/vi/"+movie.youtubeId+"/mqdefault.jpg"} alt=""/>
      <div className="admin-movie-info"><strong>{movie.title}</strong><small>{movie.genre || "Rwandan film"} · {movie.language || "Kinyarwanda"} · {movie.channelTitle || "YouTube"}</small><small>Submitted by {movie.creator?.name || movie.creator?.email || "Unknown creator"}</small>{movie.moderationNote && <small className="admin-movie-note">Note: {movie.moderationNote}</small>}<a href={"https://www.youtube.com/watch?v="+movie.youtubeId} target="_blank" rel="noreferrer">Open YouTube <ExternalLink size={12}/></a></div>
      <div className="admin-movie-actions">{status!=="published"&&<button type="button" onClick={()=>moderate(movie._id,"published")} disabled={busy===movie._id}><Check size={15}/> Publish</button>}{status!=="rejected"&&status!=="removed"&&<button type="button" className="reject" onClick={()=>moderate(movie._id,"rejected")} disabled={busy===movie._id}><X size={15}/> Reject</button>}{status==="published"&&<button type="button" className="reject" onClick={()=>moderate(movie._id,"removed")} disabled={busy===movie._id}><X size={15}/> Remove</button>}</div>
    </article>)}</div>}
  </section>;
}
