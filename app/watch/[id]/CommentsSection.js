"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageCircle, Send } from "lucide-react";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function CommentsSection({ videoId }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const loadComments = useCallback(async () => {
    try {
      const response = await fetch("/api/videos/" + encodeURIComponent(videoId) + "/comments", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load comments.");
      setComments(data.comments || []);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [videoId]);

  useEffect(() => { loadComments(); }, [loadComments]);

  async function submitComment(event) {
    event.preventDefault();
    if (!text.trim() || posting) return;
    setPosting(true);
    setError("");
    try {
      const response = await fetch("/api/videos/" + encodeURIComponent(videoId) + "/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not post your comment.");
      setComments(current => [data.comment, ...current]);
      setText("");
    } catch (e) {
      setError(e.message);
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className="movie-comments" aria-labelledby="movie-comments-title">
      <div className="movie-comments-heading">
        <h2 id="movie-comments-title"><MessageCircle size={19}/> Comments</h2>
        <span>{comments.length}</span>
      </div>
      <form className="movie-comment-form" onSubmit={submitComment}>
        <textarea value={text} onChange={event => setText(event.target.value)} placeholder="Share your thoughts about this movie…" maxLength={1000} rows={3} aria-label="Write a comment" />
        <div className="movie-comment-form-bottom">
          <small>{text.length}/1000 · Signed-in members only</small>
          <button type="submit" disabled={!text.trim() || posting}><Send size={15}/>{posting ? "Posting…" : "Post comment"}</button>
        </div>
      </form>
      {error && <p className="movie-comments-error">{error}</p>}
      {loading ? <p className="movie-comments-empty">Loading comments…</p> :
        comments.length ? <div className="movie-comment-list">{comments.map(comment => (
          <article className="movie-comment" key={comment.id}>
            <div className="movie-comment-avatar">{(comment.author || "V").trim().charAt(0).toUpperCase()}</div>
            <div className="movie-comment-content">
              <div className="movie-comment-meta"><strong>{comment.author}</strong><time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time></div>
              <p>{comment.text}</p>
            </div>
          </article>
        ))}</div> : <p className="movie-comments-empty">No comments yet. Be the first to share your thoughts.</p>}
    </section>
  );
}
