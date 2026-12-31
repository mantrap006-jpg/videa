"use client";

import { useEffect, useState } from "react";
import { Eye, RefreshCw, Trophy } from "lucide-react";

const number = (value) => Number(value || 0).toLocaleString();

export default function AdminTopVideos() {
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/analytics/top-videos?limit=20", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load most viewed videos.");
      setVideos(Array.isArray(result.videos) ? result.videos : []);
    } catch (err) {
      setError(err.message || "Could not load most viewed videos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <section className="videa-top-videos">
      <div className="videa-top-videos-head">
        <div><span className="eyebrow"><Trophy size={12}/> CONTENT PERFORMANCE</span><h2>Most viewed videos</h2><p>Published movies and episodes ranked by recorded views.</p></div>
        <button type="button" onClick={load} disabled={loading}><RefreshCw size={14}/> {loading ? "Updating…" : "Refresh"}</button>
      </div>
      {error ? <p className="videa-top-videos-error">{error}</p> : null}
      <div className="videa-top-videos-wrap">
        <table className="videa-top-videos-table">
          <thead><tr><th>Rank</th><th>Video</th><th>Type</th><th>Language</th><th><Eye size={12}/> Views</th><th>Published</th></tr></thead>
          <tbody>
            {loading && !videos.length ? <tr><td colSpan="6" className="videa-top-videos-empty">Loading video rankings…</td></tr> :
              videos.length ? videos.map((video, index) => <tr key={video.id}>
                <td data-label="Rank"><span className={"videa-top-videos-rank" + (index < 3 ? " top" : "")}>#{index + 1}</span></td>
                <td data-label="Video"><strong>{video.title}</strong>{video.youtubeId ? <a href={"https://www.youtube.com/watch?v=" + encodeURIComponent(video.youtubeId)} target="_blank" rel="noreferrer">Open on YouTube ↗</a> : null}</td>
                <td data-label="Type"><span className="videa-top-videos-type">{video.contentType === "episode" ? "Episode" : "Movie"}</span></td>
                <td data-label="Language">{video.language}</td>
                <td data-label="Views"><strong className="videa-top-videos-views">{number(video.views)}</strong></td>
                <td data-label="Published">{video.createdAt ? new Date(video.createdAt).toLocaleDateString() : "—"}</td>
              </tr>) : <tr><td colSpan="6" className="videa-top-videos-empty">No published videos found yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="videa-top-videos-note">A view is counted once per signed-in account, per video, per day. Refreshing the watch page does not inflate the count. Rankings update when you refresh this table.</p>
    </section>
  );
}
