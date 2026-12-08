"use client";

import { useEffect, useState } from "react";
import { Bell, Megaphone, Plus, RefreshCw, Send, Trash2, Wrench } from "lucide-react";

const categoryNames = { announcement: "Announcement", "platform-update": "Platform update", maintenance: "Maintenance" };

export default function AdminAnnouncements() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("announcement");
  const [status, setStatus] = useState("published");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/announcements", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load announcements.");
      setItems(data.announcements || []);
    } catch (error) { setNotice(error.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setNotice("");
    try {
      const response = await fetch("/api/announcements", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, category, status })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save announcement.");
      setTitle(""); setBody(""); setCategory("announcement");
      setNotice(data.message || "Announcement saved.");
      await load();
    } catch (error) { setNotice(error.message); }
    finally { setSaving(false); }
  }

  async function changeStatus(id, nextStatus) {
    setBusy(id); setNotice("");
    try {
      const response = await fetch("/api/announcements", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update announcement.");
      setNotice(data.message || "Announcement updated."); await load();
    } catch (error) { setNotice(error.message); }
    finally { setBusy(""); }
  }

  async function remove(id) {
    if (!window.confirm("Delete this announcement permanently?")) return;
    setBusy(id); setNotice("");
    try {
      const response = await fetch("/api/announcements", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete announcement.");
      setNotice(data.message || "Announcement deleted."); await load();
    } catch (error) { setNotice(error.message); }
    finally { setBusy(""); }
  }

  return <section className="admin-announcements card" id="admin-announcements">
    <header className="admin-announcements-head"><div><span className="eyebrow"><Megaphone size={14}/> VIDEA COMMUNICATIONS</span><h2>News & announcements</h2><p>Publish platform news and updates for everyone visiting Videa.</p></div><button type="button" className="button button-secondary" onClick={load} disabled={loading}><RefreshCw size={14}/> Refresh</button></header>
    <form className="admin-announcement-form" onSubmit={submit}>
      <div className="admin-announcement-form-title"><Plus size={16}/><strong>Create announcement</strong></div>
      <label>Title<input value={title} onChange={event=>setTitle(event.target.value)} maxLength={180} placeholder="e.g. New movies added this week" required/></label>
      <label>Message<textarea value={body} onChange={event=>setBody(event.target.value)} maxLength={10000} rows={4} placeholder="Write the update for Videa viewers and creators..." required/></label>
      <div className="admin-announcement-fields">
        <label>Category<select value={category} onChange={event=>setCategory(event.target.value)}><option value="announcement">Announcement</option><option value="platform-update">Platform update</option><option value="maintenance">Maintenance</option></select></label>
        <label>Publishing<select value={status} onChange={event=>setStatus(event.target.value)}><option value="published">Publish now</option><option value="draft">Save as draft</option></select></label>
      </div>
      <button className="button admin-announcement-submit" type="submit" disabled={saving}><Send size={14}/>{saving ? "Saving..." : status === "published" ? "Publish announcement" : "Save draft"}</button>
    </form>
    {notice && <p className="admin-announcement-notice" role="status">{notice}</p>}
    <div className="admin-announcement-list-head"><strong>Published & draft posts</strong><span>{items.length} total</span></div>
    {loading ? <p className="muted">Loading announcements…</p> : items.length === 0 ? <p className="admin-announcement-empty">No announcements yet. Create your first update above.</p> : <div className="admin-announcement-list">{items.map(item=><article className="admin-announcement-row" key={item._id}>
      <span className="admin-announcement-row-icon">{item.category === "maintenance" ? <Wrench size={17}/> : <Bell size={17}/>}</span>
      <div className="admin-announcement-row-copy"><strong>{item.title}</strong><small>{categoryNames[item.category] || "Announcement"} · {item.status === "published" ? "Published" : "Draft"} · {new Date(item.publishedAt || item.createdAt).toLocaleDateString()}</small><p>{item.body}</p></div>
      <div className="admin-announcement-row-actions"><span className={"admin-announcement-status "+(item.status === "published" ? "is-published" : "")}>{item.status}</span><button type="button" disabled={busy===item._id} onClick={()=>changeStatus(item._id,item.status==="published"?"draft":"published")}>{item.status==="published"?"Unpublish":"Publish"}</button><button type="button" className="delete" disabled={busy===item._id} onClick={()=>remove(item._id)} aria-label={"Delete "+item.title}><Trash2 size={14}/></button></div>
    </article>)}</div>}
  </section>;
}
