"use client";

import { useEffect, useState } from "react";
import { UserCircle, ShieldCheck, CalendarDays, LogOut, Clapperboard, Film } from "lucide-react";

export default function AccountPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/account", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 401 ? "Please log in to view your account." : "Could not load your account.");
        return response.json();
      })
      .then((data) => { if (alive) setUser(data.user); })
      .catch((err) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  if (loading) return <section className="account-page"><div className="card">Loading your account…</div></section>;
  if (error) return <section className="account-page"><div className="card"><h1>Account</h1><p>{error}</p><a className="button" href="/auth?mode=login">Log in</a></div></section>;
  if (!user) return null;

  const joined = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—";
  const roleLabel = user.role === "admin" ? "Administrator" : user.role === "creator" ? "Movie creator" : "Viewer";

  return (
    <section className="account-page">
      <div className="dashboard-head"><div><div className="eyebrow">PROFILE & SETTINGS</div><h1>Account</h1><p>Manage your Videa profile and movie experience.</p></div></div>
      <div className="card account-profile-card">
        <div className="account-avatar"><UserCircle size={32} /></div>
        <div><h2>{user.name || "Videa member"}</h2><p>{user.email}</p><span className="account-role"><ShieldCheck size={14} /> {roleLabel}</span></div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card"><span><ShieldCheck size={14} /> Account status</span><strong className="account-plan">{user.status === "active" || !user.status ? "Active" : user.status}</strong><small>Your Videa account</small></div>
        <div className="card stat-card"><span><CalendarDays size={14} /> Joined</span><strong className="account-date">{joined}</strong><small>Account creation date</small></div>
      </div>
      <div className="card account-shortcuts">
        <h2>Quick links</h2>
        <a href="/videos"><Film size={17} /> Browse movies</a>
        {user.role === "creator" && <a href="/creator"><Clapperboard size={17} /> Creator Studio</a>}
        {user.role === "admin" && <a href="/admin"><ShieldCheck size={17} /> Admin control center</a>}
        <a className="account-logout" href="/api/auth/logout"><LogOut size={17} /> Log out</a>
      </div>
    </section>
  );
}
