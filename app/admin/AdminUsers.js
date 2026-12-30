"use client";

import { useEffect, useState } from "react";
import { Users, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(nextPage = page, nextSearch = search, nextRole = role) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(nextPage), q: nextSearch, role: nextRole });
      const response = await fetch("/api/admin/users?" + params.toString(), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load users.");
      setUsers(data.users || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setPage(data.page || nextPage);
    } catch (err) { setError(err.message || "Could not load users."); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(1, "", "all"); }, []);

  function submitSearch(event) {
    event.preventDefault();
    const next = query.trim();
    setSearch(next);
    load(1, next, role);
  }

  function changeRole(next) {
    setRole(next);
    load(1, search, next);
  }

  return (
    <section className="videa-users" id="admin-users">
      <header className="videa-users-head">
        <div><span className="eyebrow"><Users size={13}/> ACCOUNT DIRECTORY</span><h2>Registered users</h2><p>Browse account details, roles and registration dates.</p></div>
        <button type="button" onClick={() => load(page)} disabled={loading}><RefreshCw size={14}/> Refresh</button>
      </header>
      <div className="videa-users-tools">
        <form onSubmit={submitSearch} className="videa-users-search">
          <Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email" aria-label="Search users"/><button type="submit">Search</button>
        </form>
        <label className="videa-users-role">Role
          <select value={role} onChange={(event) => changeRole(event.target.value)}>
            <option value="all">All roles</option><option value="viewer">Viewer</option><option value="user">User</option><option value="creator">Creator</option><option value="admin">Admin</option>
          </select>
        </label>
      </div>
      <div className="videa-users-summary">{total.toLocaleString()} account{total === 1 ? "" : "s"} found</div>
      {error ? <p className="videa-users-error" role="alert">{error}</p> : null}
      <div className="videa-users-table-wrap">
        <table className="videa-users-table">
          <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Registered</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="5" className="videa-users-empty">Loading user accounts…</td></tr> : users.length ? users.map((user) => (
              <tr key={user.id}>
                <td data-label="User"><strong>{user.name}</strong><small className="videa-users-id">ID: {user.id.slice(-8)}</small></td>
                <td data-label="Email" className="videa-users-email">{user.email}</td>
                <td data-label="Role"><span className={"videa-users-pill role-" + user.role}>{user.role}</span></td>
                <td data-label="Status"><span className={"videa-users-pill status-" + user.status}>{user.status}</span></td>
                <td data-label="Registered">{formatDate(user.createdAt)}</td>
              </tr>
            )) : <tr><td colSpan="5" className="videa-users-empty">No matching user accounts.</td></tr>}
          </tbody>
        </table>
      </div>
      <footer className="videa-users-pagination"><span>Page {page} of {totalPages}</span><div><button type="button" onClick={() => load(page - 1)} disabled={loading || page <= 1}><ChevronLeft size={15}/> Previous</button><button type="button" onClick={() => load(page + 1)} disabled={loading || page >= totalPages}>Next <ChevronRight size={15}/></button></div></footer>
    </section>
  );
}
