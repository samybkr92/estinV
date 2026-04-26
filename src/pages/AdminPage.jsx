import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { Users, CalendarDays, ClipboardCheck, PackageSearch, Newspaper, BarChart2, ShieldAlert, Trash2, CheckCircle, X } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const STAT_CARDS = [
  { key: "users",      label: "Total Users",    icon: Users,          color: "#00e5cc" },
  { key: "events",     label: "Events",          icon: CalendarDays,   color: "#6366f1" },
  { key: "attendance", label: "Attendance Logs", icon: ClipboardCheck, color: "#22c55e" },
  { key: "lostfound",  label: "Lost & Found",    icon: PackageSearch,  color: "#f97316" },
  { key: "news",       label: "News Articles",   icon: Newspaper,      color: "#ec4899" },
];

async function countCollection(endpoint) {
  try {
    const r = await fetch(`${API}${endpoint}`);
    const d = await r.json();
    return Array.isArray(d) ? d.length : 0;
  } catch { return 0; }
}

export default function AdminPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [stats,  setStats]   = useState({});
  const [events, setEvents]  = useState([]);
  const [lf,     setLf]      = useState([]);
  const [news,   setNews]    = useState([]);
  const [tab,    setTab]     = useState("overview");
  const [loading, setLoading] = useState(true);

  // Guard
  useEffect(() => {
    if (!isAdmin) navigate("/dashboard", { replace: true });
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      countCollection("/api/events"),
      countCollection("/api/attendance"),
      countCollection("/api/lost-found"),
      countCollection("/api/news"),
      fetch(`${API}/api/events`).then(r => r.json()).catch(() => []),
      fetch(`${API}/api/lost-found`).then(r => r.json()).catch(() => []),
      fetch(`${API}/api/news`).then(r => r.json()).catch(() => []),
    ]).then(([evCount, attCount, lfCount, newsCount, evData, lfData, newsData]) => {
      setStats({ events: evCount, attendance: attCount, lostfound: lfCount, news: newsCount });
      setEvents(Array.isArray(evData) ? evData : []);
      setLf(Array.isArray(lfData) ? lfData : []);
      setNews(Array.isArray(newsData) ? newsData : []);
    }).finally(() => setLoading(false));
  }, [isAdmin]);

  const deleteEvent = async (id) => {
    try { await fetch(`${API}/api/events/${id}`, { method: "DELETE" }); } catch {}
    setEvents(p => p.filter(e => e._id !== id));
    setStats(s => ({ ...s, events: s.events - 1 }));
  };

  const deleteLf = async (id) => {
    try { await fetch(`${API}/api/lost-found/${id}`, { method: "DELETE" }); } catch {}
    setLf(p => p.filter(i => i._id !== id));
    setStats(s => ({ ...s, lostfound: s.lostfound - 1 }));
  };

  const resolveLf = async (id) => {
    try { await fetch(`${API}/api/lost-found/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "resolved" }) }); } catch {}
    setLf(p => p.map(i => i._id === id ? { ...i, status: "resolved" } : i));
  };

  const deleteNews = async (id) => {
    try { await fetch(`${API}/api/news/${id}`, { method: "DELETE" }); } catch {}
    setNews(p => p.filter(n => n._id !== id));
    setStats(s => ({ ...s, news: s.news - 1 }));
  };

  if (!isAdmin) return null;

  const TABS = ["overview", "events", "lost & found", "news"];

  return (
    <div className="page-grid">
      <div style={{ gridColumn: "span 12" }}>
        <div className="admin-header">
          <div>
            <h2 className="card-title" style={{ fontSize: "1.4rem" }}>
              <ShieldAlert size={20} color="#ef4444" style={{ marginRight: 8, verticalAlign: "middle" }} />
              Admin Panel
            </h2>
            <p className="card-subtitle">Logged in as <strong>{user?.email}</strong></p>
          </div>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          {TABS.map(t => (
            <button key={t} className={`admin-tab${tab === t ? " admin-tab--active" : ""}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {loading && <p className="lf-empty">Loading admin data…</p>}

        {/* ── Overview ─────────────────────────────────── */}
        {!loading && tab === "overview" && (
          <>
            <div className="admin-stats-grid">
              {STAT_CARDS.map(s => (
                <div key={s.key} className="card admin-stat-card">
                  <s.icon size={24} color={s.color} />
                  <p className="admin-stat-num" style={{ color: s.color }}>{stats[s.key] ?? "—"}</p>
                  <p className="admin-stat-label">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="admin-overview-grid">
              <div className="card admin-overview-section">
                <h3 className="card-title" style={{ marginBottom: "0.8rem" }}>Recent Events</h3>
                {events.slice(0, 5).map(ev => (
                  <div key={ev._id} className="admin-row">
                    <div className="admin-row-info">
                      <p className="list-primary">{ev.title}</p>
                      <p className="list-secondary">{ev.kind} · {ev.location}</p>
                    </div>
                    <button className="admin-delete-btn" onClick={() => deleteEvent(ev._id)}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>

              <div className="card admin-overview-section">
                <h3 className="card-title" style={{ marginBottom: "0.8rem" }}>Open Lost & Found</h3>
                {lf.filter(i => i.status === "open").slice(0, 5).map(item => (
                  <div key={item._id} className="admin-row">
                    <div className="admin-row-info">
                      <p className="list-primary">{item.title}</p>
                      <p className="list-secondary">{item.type} · {item.location}</p>
                    </div>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button className="admin-resolve-btn" onClick={() => resolveLf(item._id)}><CheckCircle size={14} /></button>
                      <button className="admin-delete-btn" onClick={() => deleteLf(item._id)}><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── Events Management ────────────────────────── */}
        {!loading && tab === "events" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>All Events ({events.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr><th>Title</th><th>Kind</th><th>Location</th><th>Date</th><th>Registered</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {events.map(ev => (
                    <tr key={ev._id}>
                      <td style={{ fontWeight: 500 }}>{ev.title}</td>
                      <td><span className="badge badge--success">{ev.kind}</span></td>
                      <td>{ev.location}</td>
                      <td>{new Date(ev.datetime).toLocaleDateString()}</td>
                      <td>{(ev.registrations || []).length}</td>
                      <td>
                        <button className="admin-delete-btn" onClick={() => deleteEvent(ev._id)}><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  ))}
                  {events.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--color-text-muted)", padding: "1.5rem" }}>No events.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Lost & Found Management ──────────────────── */}
        {!loading && tab === "lost & found" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>All Lost & Found Items ({lf.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr><th>Type</th><th>Title</th><th>Category</th><th>Reporter</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {lf.map(item => (
                    <tr key={item._id}>
                      <td><span className={`lf-type-badge lf-type-badge--${item.type}`}>{item.type}</span></td>
                      <td style={{ fontWeight: 500 }}>{item.title}</td>
                      <td>{item.category}</td>
                      <td>{item.reporterName}</td>
                      <td>
                        <span className={`badge ${item.status === "resolved" ? "badge--success" : ""}`} style={item.status !== "resolved" ? { background: "rgba(249,115,22,.1)", color: "#c2410c" } : {}}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          {item.status === "open" && <button className="admin-resolve-btn" title="Mark resolved" onClick={() => resolveLf(item._id)}><CheckCircle size={14} /></button>}
                          <button className="admin-delete-btn" onClick={() => deleteLf(item._id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {lf.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--color-text-muted)", padding: "1.5rem" }}>No items.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── News Management ──────────────────────────── */}
        {!loading && tab === "news" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>All News Articles ({news.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr><th>Title</th><th>Category</th><th>Author</th><th>Featured</th><th>Published</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {news.map(a => (
                    <tr key={a._id}>
                      <td style={{ fontWeight: 500 }}>{a.title}</td>
                      <td>{a.category}</td>
                      <td>{a.author}</td>
                      <td>{a.featured ? <CheckCircle size={14} color="#22c55e" /> : <X size={14} color="#9ca3af" />}</td>
                      <td>{new Date(a.publishedAt).toLocaleDateString()}</td>
                      <td><button className="admin-delete-btn" onClick={() => deleteNews(a._id)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                  {news.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--color-text-muted)", padding: "1.5rem" }}>No articles.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
