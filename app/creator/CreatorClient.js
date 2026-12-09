"use client";

import { useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Clapperboard, Film, Search, Send, Clock3, CheckCircle2, XCircle, RefreshCw, Pencil, Trash2, Save, X, ListPlus, Plus, Play, Check, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";

const genres = ["Drama", "Comedy", "Romance", "Action", "Thriller", "Horror", "Documentary", "Historical", "Family", "Short Film"];
const statusLabel = { pending: "Under review", published: "Published", rejected: "Needs changes", removed: "Removed" };

export default function CreatorClient() {
  const [uploadType, setUploadType] = useState("movie");
  const [movieStep, setMovieStep] = useState(1);
  const [movieFile, setMovieFile] = useState(null);
  const [fileUploadProgress, setFileUploadProgress] = useState(0);
  const [seriesForm, setSeriesForm] = useState({ title: "", description: "", genre: "Drama", language: "Kinyarwanda", releaseYear: "" });
  const [seriesList, setSeriesList] = useState([]);
  const [expandedSeriesIds, setExpandedSeriesIds] = useState([]);
  const [seriesSaving, setSeriesSaving] = useState(false);
  const [seriesError, setSeriesError] = useState("");
  const [seriesMessage, setSeriesMessage] = useState("");
  const [addingEpisodeTo, setAddingEpisodeTo] = useState("");
  const [episodeForm, setEpisodeForm] = useState({ youtubeUrl: "", seasonNumber: "1", rightsConfirmed: false });
  const [episodeLookup, setEpisodeLookup] = useState(false);
  const [episodeSubmitting, setEpisodeSubmitting] = useState(false);
  const [episodeFile, setEpisodeFile] = useState(null);
  const [episodeFileProgress, setEpisodeFileProgress] = useState(0);
  const [form, setForm] = useState({ youtubeUrl: "", title: "", description: "", genre: "Drama", language: "Kinyarwanda", releaseYear: "", rightsConfirmed: false });
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState({ genre: "Drama", language: "Kinyarwanda", releaseYear: "", description: "" });
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [playlists, setPlaylists] = useState([]);
  const [playlistForm, setPlaylistForm] = useState({ title: "", description: "", movieIds: [] });
  const [playlistEditingId, setPlaylistEditingId] = useState("");
  const [playlistSaving, setPlaylistSaving] = useState(false);
  const [playlistError, setPlaylistError] = useState("");
  const [playlistMessage, setPlaylistMessage] = useState("");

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


  function toggleLibrarySeries(seriesId) {
    setExpandedSeriesIds(current => current.includes(seriesId) ? current.filter(id => id !== seriesId) : [...current, seriesId]);
  }

  async function loadSeries() {
    try {
      const response = await fetch("/api/creator/series", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load series.");
      setSeriesList(Array.isArray(data.series) ? data.series : []);
    } catch (e) { setSeriesError(e.message); }
  }

  async function createSeries(event) {
    event.preventDefault(); setSeriesError(""); setSeriesMessage(""); setSeriesSaving(true);
    try {
      const response = await fetch("/api/creator/series", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(seriesForm) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create series.");
      setSeriesMessage(data.message || "Series catalogue created.");
      setSeriesForm({ title: "", description: "", genre: "Drama", language: "Kinyarwanda", releaseYear: "" });
      await loadSeries();
    } catch (e) { setSeriesError(e.message); } finally { setSeriesSaving(false); }
  }

  async function lookupEpisode() {
    setSeriesError("");
    if (!episodeForm.youtubeUrl.trim()) { setSeriesError("Enter a YouTube episode URL first."); return; }
    setEpisodeLookup(true);
    try {
      const response = await fetch("/api/creator/youtube-details", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ youtubeUrl: episodeForm.youtubeUrl.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not verify episode.");
      setSeriesMessage("YouTube episode found: " + data.title);
    } catch (e) { setSeriesError(e.message); } finally { setEpisodeLookup(false); }
  }

  async function addEpisode(seriesId) {
    setSeriesError(""); setSeriesMessage("");
    if (episodeFile && episodeFile.type !== "video/mp4") { setSeriesError("Choose an MP4 episode file."); return; }
    if (episodeFile && episodeFile.size > 2 * 1024 * 1024 * 1024) { setSeriesError("MP4 files must be 2 GB or smaller."); return; }
    setEpisodeSubmitting(true);
    try {
      const response = await fetch("/api/creator/series/" + seriesId + "/episodes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(episodeForm) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not add episode.");
      if (episodeFile) {
        setSeriesMessage("Episode published. Uploading MP4 file…");
        await upload(episodeFile.name, episodeFile, {
          access: "private",
          multipart: true,
          handleUploadUrl: "/api/creator/video-file",
          clientPayload: JSON.stringify({ videoId: data.episode._id }),
          onUploadProgress: progress => setEpisodeFileProgress(Math.round(progress.percentage))
        });
        setSeriesMessage("Episode published with its private MP4 file. Viewers can download it for offline playback.");
      } else {
        setSeriesMessage(data.message || "Episode added.");
      }
      setEpisodeForm({ youtubeUrl: "", seasonNumber: "1", rightsConfirmed: false });
      setEpisodeFile(null); setEpisodeFileProgress(0);
      setAddingEpisodeTo(""); await loadMovies(); await loadSeries();
    } catch (e) { setSeriesError(e.message); } finally { setEpisodeSubmitting(false); }
  }

  async function toggleSeriesComplete(series) {
    setSeriesError(""); setSeriesMessage("");
    try {
      const response = await fetch("/api/creator/series/" + series._id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ completed: series.status !== "completed" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update series.");
      setSeriesMessage(data.message || "Series updated."); await loadSeries();
    } catch (e) { setSeriesError(e.message); }
  }

  async function removeSeries(series) {
    if (!window.confirm('Remove "' + series.title + '" and all its episodes from Videa?')) return;
    setSeriesError(""); setSeriesMessage("");
    try {
      const response = await fetch("/api/creator/series/" + series._id, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove series.");
      setSeriesMessage(data.message || "Series removed.");
      if (addingEpisodeTo === series._id) setAddingEpisodeTo("");
      await loadMovies(); await loadSeries(); await loadPlaylists();
    } catch (e) { setSeriesError(e.message); }
  }

  async function loadPlaylists() {
    try {
      const response = await fetch("/api/creator/playlists", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load playlists.");
      setPlaylists(Array.isArray(data.playlists) ? data.playlists : []);
    } catch (e) { setPlaylistError(e.message); }
  }
  function resetPlaylistForm() {
    setPlaylistEditingId("");
    setPlaylistForm({ title: "", description: "", movieIds: [] });
  }
  function editPlaylist(playlist) {
    setPlaylistEditingId(playlist._id);
    setPlaylistForm({ title: playlist.title || "", description: playlist.description || "", movieIds: (playlist.movies || []).map(movie => String(movie._id || movie)) });
    setPlaylistError(""); setPlaylistMessage("");
  }
  function togglePlaylistMovie(movieId) {
    setPlaylistForm(current => ({ ...current, movieIds: current.movieIds.includes(movieId) ? current.movieIds.filter(id => id !== movieId) : [...current.movieIds, movieId] }));
  }
  async function savePlaylist(event) {
    event.preventDefault(); setPlaylistError(""); setPlaylistMessage(""); setPlaylistSaving(true);
    try {
      const response = await fetch(playlistEditingId ? "/api/creator/playlists/" + playlistEditingId : "/api/creator/playlists", {
        method: playlistEditingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(playlistForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save playlist.");
      setPlaylistMessage(data.message || "Playlist saved."); resetPlaylistForm(); await loadPlaylists();
    } catch (e) { setPlaylistError(e.message); }
    finally { setPlaylistSaving(false); }
  }
  async function deletePlaylist(playlist) {
    if (!window.confirm('Delete playlist "' + playlist.title + '"?')) return;
    setPlaylistError("");
    try {
      const response = await fetch("/api/creator/playlists/" + playlist._id, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete playlist.");
      setPlaylistMessage(data.message || "Playlist deleted."); if (playlistEditingId === playlist._id) resetPlaylistForm(); await loadPlaylists();
    } catch (e) { setPlaylistError(e.message); }
  }

  useEffect(() => { loadMovies(); loadPlaylists(); loadSeries(); }, []);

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
      setMovieStep(2);
      setMessage("YouTube movie details retrieved. Complete the details and publish.");
    } catch (e) { setError(e.message); }
    finally { setLookingUp(false); }
  }

  async function submitMovie(event) {
    event.preventDefault(); setError(""); setMessage("");
    if (!form.title.trim()) { setError("Retrieve the movie details from YouTube first."); return; }
    if (!form.rightsConfirmed) { setError("Confirm that you have permission to submit this movie."); return; }
    if (movieFile && movieFile.type !== "video/mp4") { setError("Choose an MP4 movie file."); return; }
    if (movieFile && movieFile.size > 2 * 1024 * 1024 * 1024) { setError("MP4 files must be 2 GB or smaller."); return; }
    setSubmitting(true);
    try {
      const response = await fetch("/api/creator/videos", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit movie.");
      if (movieFile) {
        setMessage("Movie published. Uploading MP4 file…");
        await upload(movieFile.name, movieFile, {
          access: "private",
          multipart: true,
          handleUploadUrl: "/api/creator/video-file",
          clientPayload: JSON.stringify({ videoId: data.video._id }),
          onUploadProgress: (progress) => setFileUploadProgress(Math.round(progress.percentage))
        });
        setMessage("Movie published with its private MP4 file. Viewers can now download it for offline playback.");
      } else {
        setMessage(data.message || "Movie published successfully.");
      }
      setForm({ youtubeUrl: "", title: "", description: "", genre: "Drama", language: "Kinyarwanda", releaseYear: "", rightsConfirmed: false });
      setMovieFile(null);
      setFileUploadProgress(0);
      setMovieStep(1);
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
          <p className="muted">Your Creator account is active. Publish movies or build a series catalogue and add episodes.</p>
        </div>
        <div className="creator-plan card">
          <CheckCircle2 size={22} />
          <span>Creator access</span>
          <strong>Active</strong>
          <small>No subscription required. Movies and episodes publish automatically.</small>
        </div>
      </div>

      <div className="creator-upload-type card">
        <label>What are you uploading? <select value={uploadType} onChange={e => setUploadType(e.target.value)}><option value="movie">Movie</option><option value="series">Series</option></select></label>
        <p>{uploadType === "movie" ? "Publish one complete movie." : "Create a series catalogue first, then add episodes."}</p>
      </div>
      <div className="creator-grid">
        {uploadType === "movie" ? <form onSubmit={submitMovie} className="card creator-form">
          <div className="eyebrow"><Film size={15} /> NEW MOVIE</div>
          <h2>Publish a movie</h2>
          <div className="creator-wizard-progress" aria-label="Movie publishing steps">
            <span className={movieStep === 1 ? "active" : "complete"}><b>1</b> Video link</span>
            <i />
            <span className={movieStep === 2 ? "active" : ""}><b>2</b> Movie details</span>
          </div>
          {movieStep === 1 && <>
            <label>YouTube movie URL
              <input required type="url" value={form.youtubeUrl} placeholder="https://www.youtube.com/watch?v=..." onChange={e => setForm({ ...form, youtubeUrl: e.target.value, title: "", description: "" })} />
            </label>
            <button className="button" type="button" onClick={lookupMovie} disabled={lookingUp || !form.youtubeUrl.trim()}>
              <Search size={16}/> {lookingUp ? "Retrieving details..." : "Verify video and continue"}
            </button>
          </>}
          {movieStep === 2 && <>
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
              <option>Kinyarwanda</option><option>English</option><option>French</option><option>Swahili</option><option>Others</option>
            </select>
          </label>
          <label className="creator-rights-confirm">
            <input type="checkbox" checked={form.rightsConfirmed} onChange={e => setForm({ ...form, rightsConfirmed: e.target.checked })}/>
            I own this movie or have permission from the rights holder to submit and promote it on Videa.
          </label>
          <label className="creator-mp4-upload">
            Optional MP4 movie file
            <input type="file" accept="video/mp4,.mp4" onChange={e => setMovieFile(e.target.files?.[0] || null)} />
            <small>Upload an MP4 you own or are authorized to distribute. Maximum 2 GB. This enables Videa playback and offline downloads. YouTube link remains available as a fallback.</small>
          </label>
          {submitting && movieFile && fileUploadProgress > 0 && <p className="muted" role="status">Uploading MP4: {fileUploadProgress}%</p>}
          <button className="button creator-submit-button" type="submit" disabled={submitting || !form.rightsConfirmed}>
            <Send size={16}/> {submitting ? "Publishing..." : "Publish movie"}
          </button>
          <button type="button" className="button button-secondary creator-step-back" onClick={() => setMovieStep(1)}>Back to video link</button>
          </>}
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </form> : <div className="card creator-form creator-series-create">
          <div className="eyebrow"><Clapperboard size={15}/> SERIES CATALOGUE</div>
          <h2>Create a series catalogue</h2>
          <p className="muted">Add the series title and catalogue details once. You can upload episodes separately afterward.</p>
          <form onSubmit={createSeries}>
            <label>Series title<input required minLength={2} maxLength={160} value={seriesForm.title} onChange={e=>setSeriesForm({...seriesForm,title:e.target.value})} placeholder="e.g. Umuryango"/></label>
            <label>Series description<textarea rows={4} maxLength={5000} value={seriesForm.description} onChange={e=>setSeriesForm({...seriesForm,description:e.target.value})} placeholder="Describe the story and series"/></label>
            <div className="creator-form-row">
              <label>Genre<select value={seriesForm.genre} onChange={e=>setSeriesForm({...seriesForm,genre:e.target.value})}>{genres.map(genre=><option key={genre}>{genre}</option>)}</select></label>
              <label>Release year<input type="number" min="1900" max={new Date().getFullYear()+2} value={seriesForm.releaseYear} onChange={e=>setSeriesForm({...seriesForm,releaseYear:e.target.value})} placeholder="2026"/></label>
            </div>
            <label>Original language<select value={seriesForm.language} onChange={e=>setSeriesForm({...seriesForm,language:e.target.value})}><option>Kinyarwanda</option><option>English</option><option>French</option><option>Swahili</option><option>Other</option></select></label>
            <button className="button" type="submit" disabled={seriesSaving || !seriesForm.title.trim()}><Plus size={16}/>{seriesSaving ? "Creating catalogue..." : "Create series catalogue"}</button>
          </form>
          <div className="creator-series-list">
            <div className="creator-series-heading"><div><div className="eyebrow"><ListPlus size={14}/> YOUR SHOWS</div><h3>My series catalogues</h3></div><span className="creator-series-count">{seriesList.length} {seriesList.length === 1 ? "series" : "series"}</span></div>
            {!seriesList.length ? <p className="muted">No series catalogues yet.</p> : seriesList.map(series=><article className="creator-series-item" key={series._id}>
              <div className="creator-series-main">
                <div className="creator-series-icon"><Clapperboard size={20}/></div>
                <div className="creator-series-copy"><strong>{series.title}</strong><small>{series.genre} <span>·</span> {series.language}</small></div>
                <span className={"creator-series-status " + (series.status === "completed" ? "is-complete" : "is-ongoing")}>{series.status === "completed" ? "Completed" : "Ongoing"}</span>
              </div>
              <div className="creator-row-actions">
                <button type="button" className="button button-secondary" onClick={()=>{setAddingEpisodeTo(addingEpisodeTo===series._id?"":series._id);setEpisodeForm({youtubeUrl:"",seasonNumber:"1",rightsConfirmed:false});}}><Plus size={14}/> Add episode</button>
                <button type="button" className="button button-secondary" onClick={()=>toggleSeriesComplete(series)}>{series.status === "completed" ? "Reopen series" : "Complete series"}</button>
              </div>
              {addingEpisodeTo === series._id && <div className="creator-episode-form">
                <div className="creator-episode-heading"><div className="creator-episode-icon"><Film size={18}/></div><div><span className="eyebrow">NEW EPISODE</span><h4>Add episode to {series.title}</h4><p>Verify the YouTube video, then publish it to this series.</p></div></div>
                <label>YouTube episode URL<input type="url" required value={episodeForm.youtubeUrl} onChange={e=>setEpisodeForm({...episodeForm,youtubeUrl:e.target.value})} placeholder="https://www.youtube.com/watch?v=..."/></label>
                <label className="creator-mp4-upload">Optional MP4 episode file<input type="file" accept="video/mp4,.mp4" onChange={e=>setEpisodeFile(e.target.files?.[0] || null)}/><small>Optional: add an MP4 you own or are authorized to distribute. Maximum 2 GB. It enables Videa playback and offline downloads.</small></label>
                {episodeSubmitting && episodeFile && episodeFileProgress > 0 && <p className="muted">Uploading MP4: {episodeFileProgress}%</p>}
                <div className="creator-form-row"><label>Season number<input type="number" min="1" max="100" value={episodeForm.seasonNumber} onChange={e=>setEpisodeForm({...episodeForm,seasonNumber:e.target.value})}/></label><button type="button" className="button button-secondary creator-check-episode" onClick={lookupEpisode} disabled={episodeLookup || !episodeForm.youtubeUrl.trim()}><Search size={14}/>{episodeLookup ? "Checking..." : "Check YouTube video"}</button></div>
                <label className="creator-rights-confirm"><input type="checkbox" checked={episodeForm.rightsConfirmed} onChange={e=>setEpisodeForm({...episodeForm,rightsConfirmed:e.target.checked})}/> I own this episode or have permission from the rights holder.</label>
                <div className="creator-row-actions"><button type="button" className="button" onClick={()=>addEpisode(series._id)} disabled={episodeSubmitting || !episodeForm.rightsConfirmed || !episodeForm.youtubeUrl.trim()}>{episodeSubmitting ? "Adding..." : "Publish episode"}</button><button type="button" className="button button-secondary" onClick={()=>setAddingEpisodeTo("")}>Cancel</button></div>
              </div>}
            </article>)}
          </div>
          {seriesMessage && <p className="success" role="status">{seriesMessage}</p>}{seriesError && <p className="error" role="alert">{seriesError}</p>}
        </div>}

        <div className="card creator-submissions">
          <div className="creator-submissions-heading">
            <div><div className="eyebrow">YOUR LIBRARY</div><h2>My movie submissions</h2></div>
            <button type="button" className="button button-secondary" onClick={loadMovies} disabled={loading}><RefreshCw size={15}/> Refresh</button>
          </div>
          {loading ? <p className="muted">Loading your submissions...</p> : movies.filter(movie => movie.contentType !== "episode").length === 0 && seriesList.length === 0 ? <p className="muted">You have not submitted any movies or series yet.</p> : <>
            {seriesList.map(series => {
              const episodes = movies.filter(video => video.contentType === "episode" && String(video.series) === String(series._id)).sort((a,b) => (a.seasonNumber-b.seasonNumber) || (a.episodeNumber-b.episodeNumber));
              return <article className="creator-submission-row creator-series-submission" key={"series-"+series._id}>
                <div className="creator-series-submission-art"><Clapperboard size={24}/></div>
                <div className="creator-submission-details">
                  <strong>{series.title}</strong>
                  <small>{series.genre || "Drama"} · {series.language || "Kinyarwanda"} · {series.status === "completed" ? "Completed" : "Ongoing"}</small>
                  <small>{episodes.length} {episodes.length === 1 ? "episode" : "episodes"} · Automatic series playlist</small>
                  <button type="button" className="creator-series-fold-toggle" onClick={() => toggleLibrarySeries(series._id)} aria-expanded={expandedSeriesIds.includes(series._id)} aria-controls={"creator-library-episodes-" + series._id}>{expandedSeriesIds.includes(series._id) ? <><ChevronUp size={14}/> Hide episodes</> : <><ChevronDown size={14}/> Show episodes</>}</button>
                  {expandedSeriesIds.includes(series._id) && <div className="creator-library-episodes" id={"creator-library-episodes-" + series._id}>{episodes.map(episode => <div className="creator-episode-submission" key={episode._id}>
                    <span>S{String(episode.seasonNumber || 1).padStart(2,"0")} · EP{String(episode.episodeNumber || 1).padStart(2,"0")}</span>
                    <strong>{episode.title}</strong>
                    <small>{statusLabel[episode.status] || "Published"}</small>
                    {episode.youtubeId && <a className="creator-episode-watch" href={"https://www.youtube.com/watch?v=" + episode.youtubeId} target="_blank" rel="noreferrer" aria-label={"Watch " + episode.title}><Play size={12}/> Watch</a>}
                  </div>)}</div>}
                </div>
                <div className="creator-submission-actions creator-library-series-actions">
                  <span className="creator-status creator-status-published"><CheckCircle2 size={14}/> Series catalogue</span>
                  <div className="creator-row-actions">
                    <button type="button" className="button button-secondary" onClick={() => { setUploadType("series"); setAddingEpisodeTo(series._id); setEpisodeForm({ youtubeUrl: "", seasonNumber: "1", rightsConfirmed: false }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                      <Plus size={14}/> Add episode
                    </button>
                    <button type="button" className="button button-secondary" onClick={() => toggleSeriesComplete(series)}>
                      {series.status === "completed" ? <><RotateCcw size={14}/> Reopen</> : <><Check size={14}/> Complete</>}
                    </button>
                    <button type="button" className="button button-danger" onClick={() => removeSeries(series)}>
                      <Trash2 size={14}/> Remove
                    </button>
                  </div>
                </div>
              </article>;
            })}
            {movies.filter(movie => movie.contentType !== "episode").map(movie => (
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
          </>}
        </div>
      </div>

      <section className="creator-playlists card">
        <div className="creator-playlists-heading">
          <div><div className="eyebrow"><ListPlus size={14}/> CURATED COLLECTIONS</div><h2>My playlists</h2><p>Organize movies from your own library into collections.</p></div>
          <span className="creator-playlist-total">{playlists.length} {playlists.length === 1 ? "playlist" : "playlists"}</span>
        </div>
        <form className="creator-playlist-form" onSubmit={savePlaylist}>
          <div className="creator-playlist-form-head"><h3>{playlistEditingId ? "Edit playlist" : "Create a playlist"}</h3>{playlistEditingId && <button type="button" className="button button-secondary" onClick={resetPlaylistForm}>Cancel edit</button>}</div>
          <label>Playlist name<input required minLength={2} maxLength={80} value={playlistForm.title} onChange={e => setPlaylistForm({...playlistForm,title:e.target.value})} placeholder="e.g. Best of Rwandan Drama"/></label>
          <label>Description<textarea rows={2} maxLength={500} value={playlistForm.description} onChange={e => setPlaylistForm({...playlistForm,description:e.target.value})} placeholder="Describe this collection"/></label>
          <div className="creator-playlist-picker"><div className="creator-playlist-picker-title"><strong>Add movies</strong><span>{playlistForm.movieIds.length} selected</span></div>
            {movies.filter(movie => movie.contentType !== "episode" && movie.status !== "removed").length === 0 ? <p className="muted">Submit movies first to add them to a playlist.</p> : movies.filter(movie => movie.contentType !== "episode" && movie.status !== "removed").map(movie => (
              <label className="creator-playlist-option" key={movie._id}><input type="checkbox" checked={playlistForm.movieIds.includes(String(movie._id))} onChange={() => togglePlaylistMovie(String(movie._id))}/><img src={movie.youtubeId ? "https://img.youtube.com/vi/"+movie.youtubeId+"/mqdefault.jpg" : "/videa-icon.svg"} alt=""/><span><strong>{movie.title}</strong><small>{statusLabel[movie.status] || "Under review"}</small></span></label>
            ))}
          </div>
          <button className="button" type="submit" disabled={playlistSaving || !playlistForm.title.trim() || playlistForm.movieIds.length === 0}><Plus size={15}/>{playlistSaving ? "Saving playlist..." : playlistEditingId ? "Save playlist" : "Create playlist"}</button>
          {playlistMessage && <p className="success" role="status">{playlistMessage}</p>}{playlistError && <p className="error" role="alert">{playlistError}</p>}
        </form>
        <div className="creator-playlist-list">
          {playlists.length === 0 ? <p className="muted">No playlists yet. Create your first collection above.</p> : playlists.map(playlist => (
            <article className="creator-playlist-card" key={playlist._id}><div className="creator-playlist-card-icon"><ListPlus size={19}/></div><div className="creator-playlist-card-copy"><strong>{playlist.title}</strong><p>{playlist.description || "No description added."}</p><small>{(playlist.movies || []).length} {playlist.series ? "episodes" : "movies"} · Updated {new Date(playlist.updatedAt || playlist.createdAt).toLocaleDateString()}</small></div>{playlist.series ? <span className="creator-auto-playlist-label"><CheckCircle2 size={13}/> Auto series playlist</span> : <div className="creator-row-actions"><button type="button" className="button button-secondary" onClick={() => editPlaylist(playlist)}><Pencil size={14}/> Edit</button><button type="button" className="button button-secondary" onClick={() => deletePlaylist(playlist)}><Trash2 size={14}/> Delete</button></div>}</article>
          ))}
        </div>
      </section>
    </section>
  );
}
