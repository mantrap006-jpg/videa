"use client";

import { useEffect, useState } from "react";
import { Activity, UserPlus, Users, Eye, RefreshCw } from "lucide-react";

const number = (value) => Number(value || 0).toLocaleString();

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/analytics/visitors", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Analytics could not be loaded.");
      setData(result);
    } catch (err) {
      setError(err.message || "Analytics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const max = Math.max(1, ...(data?.daily || []).flatMap((item) => [item.visitors, item.users]));
  return (
    <section className="videa-analytics">
      <div className="videa-analytics-head">
        <div><span className="eyebrow">AUDIENCE OVERVIEW</span><h2>Users & website visitors</h2><p>Daily visitor and new account activity for the last 30 days.</p></div>
        <button type="button" onClick={load} disabled={loading} aria-label="Refresh analytics"><RefreshCw size={15}/> {loading ? "Updating…" : "Refresh"}</button>
      </div>
      {error ? <p className="videa-analytics-error">{error}</p> : null}
      <div className="videa-analytics-cards">
        <article><Eye size={19}/><span><small>Visitors today</small><strong>{loading && !data ? "—" : number(data?.todayVisitors)}</strong></span></article>
        <article><UserPlus size={19}/><span><small>New users today</small><strong>{loading && !data ? "—" : number(data?.todayUsers)}</strong></span></article>
        <article><Activity size={19}/><span><small>Visitors · 30 days</small><strong>{loading && !data ? "—" : number(data?.total30dVisitors)}</strong></span></article>
        <article><Users size={19}/><span><small>New users · 30 days</small><strong>{loading && !data ? "—" : number(data?.total30dUsers)}</strong></span></article>
      </div>
      <div className="videa-analytics-chart">
        <div className="videa-analytics-legend"><span><i className="visitor-dot"/> Visitors</span><span><i className="users-dot"/> New users</span></div>
        {loading && !data ? <p className="videa-analytics-empty">Loading activity…</p> : data?.daily?.length ? <div className="videa-analytics-bars">
          {data.daily.map((item) => <div className="videa-analytics-day" key={item.day} title={item.day + ": " + item.visitors + " visitors, " + item.users + " new users"}>
            <div className="videa-analytics-bar-pair">
              <span className="visitor-bar" style={{ height: Math.max(item.visitors ? 3 : 1, item.visitors / max * 100) + "%" }}/>
              <span className="users-bar" style={{ height: Math.max(item.users ? 3 : 1, item.users / max * 100) + "%" }}/>
            </div>
            <small>{new Date(item.day + "T00:00:00Z").toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" })}</small>
          </div>)}
        </div> : <p className="videa-analytics-empty">No activity recorded yet.</p>}
      </div>
      <p className="videa-analytics-note">Visitors are unique browser identifiers per day. New users are accounts created that day. The chart uses UTC dates.</p>
    </section>
  );
}
