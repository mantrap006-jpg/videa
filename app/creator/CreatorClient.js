"use client";

import { useEffect, useState } from "react";
import { Clapperboard, Film, Search, Send, Clock3, CheckCircle2, XCircle, RefreshCw, Pencil, Trash2, Save, X } from "lucide-react";

const genres = ["Drama", "Comedy", "Romance", "Action", "Thriller", "Horror", "Documentary", "Historical", "Family", "Short Film"];
const statusLabel = { pending: "Under review", published: "Published", rejected: "Needs changes", removed: "Removed" };

export default function CreatorClient() {
  const [form, setForm] = useState({ youtubeUrl: "", title: "", description: "", genre: "Drama", language: "Kinyarwanda", releaseYear: "", rightsConfirmed: false });
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");\n  const [editingId, setEditingId] = useState("");\n  const [editForm, setEditForm] = useState({ genre: "Drama", language: "Kinyarwanda", releaseYear: "", description: "" });\n  const [savingId, setSavingId] = useState("");\n  const [deletingId, setDeletingId] = useState("");

  async function loadMovies() {
    setLoading(true);
    try {
      const response = await fetch("/api/creator/videos", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load submissions.");
      setMovies(Array.isArray(data.videos) ? data.videos : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }


  function startEditing(movie) {
    setError(""); setMessage("");
    setEditingId(movie._id);
    setEditForm({
      genre: movie.genre || "Drama",
      language: movie.language || "Kinyarwanda",
      releaseYear: movie.releaseYear || "",
      description: movie.description || ""
    });
  }

  async function saveMovie(movieId) {
    setError(""); setMessage(""); setSavingId(movieId);
    try {
      const response = await fetch(`/api/creator/videos/${movieId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update movie.");
      setEditingId("");
      setMessage(data.message || "Movie updated.");
      await loadMovies();
    } catch (e) { setError(e.message); }
    finally { setSavingId(""); }
  }

  async function removeMovie(movie) {
    const confirmed = window.confirm(`Remove "${movie.title}" from your movie library?`);
    if (!confirmed) return;
    setError(""); setMessage(""); setDeletingId(movie._id);
    try {
      const response = await fetch(`/api/creator/videos/${movie._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove movie.");
      setMessage(data.message || "Movie removed.");
      if (editingId === movie._id) setEditingId("");
      await loadMovies();
    } catch (e) { setError(e.message); }
    finally { setDeletingId(""); }
  }
\n  useEffect(() => { loadMovies(); }, []);

  async function lookupMovie() {
    setError(""); setMessage("");
    if (!form.youtubeUrl.trim()) { setError("Enter a YouTube movie URL first."); return; }
    setLookingUp(true);
    try {
      const response = await fetch("/api/creator/youtube-details", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeUrl: form.youtubeUrl.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not retrieve YouTube details.");
      setForm(current => ({ ...current, title: data.title || "", description: data.description || "" }));
      setMessage("YouTube movie details retrieved. Complete the details and submit for review.");
    } catch (e) { setError(e.message); }
    finally { setLookingUp(false); }
  }

  async function submitMovie(event) {
    event.preventDefault(); setError(""); setMessage("");
    if (!form.title.trim()) { setError("Retrieve the movie details from YouTube first."); return; }
    if (!form.rightsConfirmed) { setError("Confirm that you have permission to submit this movie."); return; }
    setSubmitting(true);
    try {
      const response = await fetch("/api/creator/videos", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit movie.");
      setMessage(data.message || "Movie submitted for review.");
      setForm({ youtubeUrl: "", title: "", description: "", genre: "Drama", language: "Kinyarwanda", releaseYear: "", rightsConfirmed: false });
      await loadMovies();
    } catch (e) { setError(e.message); }
    finally { setSubmitting(false); }
  }

  return (
    <section className="creator-page">
      <div className="creator-hero">
        <div>
          <div className="eyebrow"><Clapperboard size={15} /> VIDEA CREATOR STUDIO</div>
          <h1>Share Rwandan cinema with the world.</h1>
          <p className="muted">Your Creator account is active. Submit YouTube movies for free and track their review status.</p>
        </div>
        <div className="creator-plan card">
          <CheckCircle2 size={22} />
          <span>Creator access</span>
          <strong>Active</strong>
          <small>No subscription required. Movie submissions are reviewed before publication.</small>
        </div>
      </div>

      <div className="creator-grid">
        <form onSubmit={submitMovie} className="card creator-form">
          <div className="eyebrow"><Film size={15} /> NEW MOVIE</div>
          <h2>Submit a YouTube movie</h2>
          <label>YouTube movie URL
            <input required type="url" value={form.youtubeUrl} placeholder="https://www.youtube.com/watch?v=..." onChange={e => setForm({ ...form, youtubeUrl: e.target.value, title: "", description: "" })} />
          </label>
          <button className="button" type="button" onClick={lookupMovie} disabled={lookingUp}>
            <Search size={16}/> {lookingUp ? "Retrieving details..." : "Retrieve movie details"}
          </button>
          {form.title && <div className="creator-movie-preview">
            <strong>{form.title}</strong>
            <p>{form.description}</p>
          </div>}
          <label>Movie title
            <input required readOnly value={form.title} placeholder="Retrieved from YouTube" />
          </label>
          <label>Description
            <textarea rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={5000}/>
          </label>
          <div className="creator-form-row">
            <label>Genre
              <select value={form.genre} onChange={e => setForm({ ...form, genre: e.target.value })}>{genres.map(genre => <option key={genre}>{genre}</option>)}</select>
            </label>
            <label>Release year
              <input type="number" min="1900" max={new Date().getFullYear()+2} value={form.releaseYear} onChange={e => setForm({ ...form, releaseYear: e.target.value })} placeholder="2026"/>
            </label>
          </div>
          <label>Original language
            <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
              <option>Kinyarwanda</option><option>English</option><option>French</option><option>Swahili</option><option>Other</option>
            </select>
          </label>
          <label className="creator-rights-confirm">
            <input type="checkbox" checked={form.rightsConfirmed} onChange={e => setForm({ ...form, rightsConfirmed: e.target.checked })}/>
            I own this movie or have permission from the rights holder to submit and promote it on Videa.
          </label>
          <button className="button creator-submit-button" type="submit" disabled={submitting || !form.rightsConfirmed}>
            <Send size={16}/> {submitting ? "Submitting..." : "Submit movie for review"}
          </button>
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </form>

        <div className="card creator-submissions">
          <div className="creator-submissions-heading">
            <div><div className="eyebrow">YOUR LIBRARY</div><h2>My movie submissions</h2></div>
            <button type="button" className="button button-secondary" onClick={loadMovies} disabled={loading}><RefreshCw size={15}/> Refresh</button>
          </div>
          {loading ? <p className="muted">Loading your submissions...</p> : movies.length === 0 ? <p className="muted">You have not submitted any movies yet.</p> : movies.map(movie => (
            <article className="creator-submission-row" key={movie._id}>
              <img src={movie.youtubeId ? "https://img.youtube.com/vi/"+movie.youtubeId+"/mqdefault.jpg" : "/videa-icon.svg"} alt="" />
              <div className="creator-submission-details">
                <strong>{movie.title}</strong>
                <small>{movie.genre || "Drama"} · {movie.language || "Kinyarwanda"}{movie.releaseYear ? " · "+movie.releaseYear : ""}</small>
                <small>{statusLabel[movie.status] || "Under review"}</small>
                {movie.moderationNote && <small>{movie.moderationNote}</small>}
                {editingId === movie._id && (
                  <div className="creator-edit-panel">
                    <label>Genre
                      <select value={editForm.genre} onChange={e => setEditForm({ ...editForm, genre: e.target.value })}>{genres.map(genre => <option key={genre}>{genre}</option>)}</select>
                    </label>
                    <label>Language
                      <select value={editForm.language} onChange={e => setEditForm({ ...editForm, language: e.target.value })}>
                        <option>Kinyarwanda</option><option>English</option><option>French</option><option>Swahili</option><option>Other</option>
                      </select>
                    </label>
                    <label>Release year
                      <input type="number" min="1900" max={new Date().getFullYear()+2} value={editForm.releaseYear} onChange={e => setEditForm({ ...editForm, releaseYear: e.target.value })} placeholder="2026"/>
                    </label>
                    <label>Description
                      <textarea rows={3} maxLength={5000} value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })}/>
                    </label>
                    <div className="creator-row-actions">
                      <button type="button" className="button" onClick={() => saveMovie(movie._id)} disabled={savingId === movie._id}>
                        <Save size={15}/> {savingId === movie._id ? "Saving..." : "Save changes"}
                      </button>
                      <button type="button" className="button button-secondary" onClick={() => setEditingId("")}><X size={15}/> Cancel</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="creator-submission-actions">
                <span className={"creator-status creator-status-"+(movie.status || "pending")}>{movie.status === "published" ? <CheckCircle2 size={15}/> : movie.status === "rejected" ? <XCircle size={15}/> : <Clock3 size={15}/>} {statusLabel[movie.status] || "Under review"}</span>
                {movie.status !== "removed" && (
                  <div className="creator-row-actions">
                    <button type="button" className="button button-secondary" onClick={() => editingId === movie._id ? setEditingId("") : startEditing(movie)} disabled={Boolean(savingId || deletingId)}>
                      <Pencil size={14}/> Edit
                    </button>
                    <button type="button" className="button button-secondary" onClick={() => removeMovie(movie)} disabled={Boolean(savingId || deletingId)}>
                      <Trash2 size={14}/> {deletingId === movie._id ? "Removing..." : "Remove"}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
