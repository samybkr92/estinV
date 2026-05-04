import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { useNavigate } from "react-router-dom";
import { Users, CalendarDays, ClipboardCheck, PackageSearch, Newspaper, ShieldAlert, Trash2, CheckCircle, X } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "";

async function countCollection(endpoint) {
  try {
    const r = await fetch(`${API}${endpoint}`);
    const d = await r.json();
    return Array.isArray(d) ? d.length : 0;
  } catch { return 0; }
}

export default function AdminPage() {
  const { user, isAdmin } = useAuth();
  const { t, lang } = useUi();
  const navigate = useNavigate();

  const [stats,   setStats]   = useState({});
  const [events,  setEvents]  = useState([]);
  const [lf,      setLf]      = useState([]);
  const [news,    setNews]    = useState([]);
  const [users,   setUsers]   = useState([]);
  const [tab,     setTab]     = useState("overview");
  const [loading, setLoading] = useState(true);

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
      fetch(`${API}/api/admin/users`).then(r => r.json()).catch(() => []),
    ]).then(([evCount, attCount, lfCount, newsCount, evData, lfData, newsData, userData]) => {
      setStats({ events: evCount, attendance: attCount, lostfound: lfCount, news: newsCount, users: userData.length });
      setEvents(Array.isArray(evData) ? evData : []);
      setLf(Array.isArray(lfData) ? lfData : []);
      setNews(Array.isArray(newsData) ? newsData : []);
      setUsers(Array.isArray(userData) ? userData : []);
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
    try {
      await fetch(`${API}/api/lost-found/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved", autoResolve: true }),
      });
    } catch {}
    setLf(p => p.filter(i => i._id !== id));
  };

  const deleteNews = async (id) => {
    try { await fetch(`${API}/api/news/${id}`, { method: "DELETE" }); } catch {}
    setNews(p => p.filter(n => n._id !== id));
    setStats(s => ({ ...s, news: s.news - 1 }));
  };

  if (!isAdmin) return null;

  const STAT_CARDS = [
    { key: "events",     label: t("admin.events"),        icon: CalendarDays,   color: "#00e5cc" },
    { key: "attendance", label: t("admin.attendanceLogs"), icon: ClipboardCheck, color: "#22c55e" },
    { key: "lostfound",  label: t("admin.lostFound"),     icon: PackageSearch,  color: "#f97316" },
    { key: "news",       label: t("admin.news"),           icon: Newspaper,      color: "#ec4899" },
  ];

  const TABS = [
    { key:"events",     label: t("admin.events") },
    { key:"lostfound",  label: t("admin.lostFound") },
    { key:"news",       label: t("admin.news") },
    { key:"users",      label: t("admin.totalUsers") },
  ];

  return (
    <div className="page-grid">
      <div style={{ gridColumn: "span 12" }}>
        <div className="admin-header">
          <div>
            <h2 className="card-title" style={{ fontSize: "1.4rem" }}>
              <ShieldAlert size={20} color="#ef4444" style={{ marginRight: 8, verticalAlign: "middle" }} />
              {t("admin.title")}
            </h2>
            <p className="card-subtitle">{t("admin.loggedAs")} <strong>{user?.email}</strong></p>
          </div>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          {TABS.map(tb => (
            <button key={tb.key} className={`admin-tab${tab === tb.key ? " admin-tab--active" : ""}`} onClick={() => setTab(tb.key)}>
              {tb.label}
            </button>
          ))}
        </div>

        {loading && <p className="lf-empty">{t("admin.loading")}</p>}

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
                <h3 className="card-title" style={{ marginBottom: "0.8rem" }}>{t("admin.recentEvents")}</h3>
                {events.slice(0, 5).map(ev => (
                  <div key={ev._id} className="admin-row">
                    <div className="admin-row-info">
                      <p className="list-primary">{ev.title}</p>
                      <p className="list-secondary">{ev.kind} · {ev.location}</p>
                    </div>
                    <button className="admin-delete-btn" onClick={() => deleteEvent(ev._id)}><Trash2 size={14} /></button>
                  </div>
                ))}
                {events.length === 0 && <p className="card-subtitle">{t("admin.noEvents")}</p>}
              </div>

              <div className="card admin-overview-section">
                <h3 className="card-title" style={{ marginBottom: "0.8rem" }}>{t("admin.openLostFound")}</h3>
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
                {lf.filter(i=>i.status==="open").length === 0 && <p className="card-subtitle">{t("admin.noItems")}</p>}
              </div>
            </div>
          </>
        )}

        {/* ── Events Management ────────────────────────── */}
        {!loading && tab === "events" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>{t("admin.allEvents")} ({events.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>{t("admin.title2")}</th>
                    <th>{t("admin.kind")}</th>
                    <th>{t("admin.location")}</th>
                    <th>{t("admin.date")}</th>
                    <th>{t("admin.registered")}</th>
                    <th>{t("admin.actions")}</th>
                  </tr>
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
                  {events.length === 0 && <tr><td colSpan={6} style={{ textAlign:"center", color:"var(--text-muted)", padding:"1.5rem" }}>{t("admin.noEvents")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Lost & Found Management ──────────────────── */}
        {!loading && tab === "lostfound" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>{t("admin.allLostFound")} ({lf.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>{t("admin.type")}</th>
                    <th>{t("admin.title2")}</th>
                    <th>{t("admin.category")}</th>
                    <th>{t("admin.reporter")}</th>
                    <th>{t("admin.status")}</th>
                    <th>{t("admin.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {lf.map(item => (
                    <tr key={item._id}>
                      <td><span className={`lf-type-badge lf-type-badge--${item.type}`}>{item.type}</span></td>
                      <td style={{ fontWeight: 500 }}>{item.title}</td>
                      <td>{item.category}</td>
                      <td>{item.reporterName}</td>
                      <td>
                        <span className={`badge ${item.status === "resolved" ? "badge--success" : ""}`}
                          style={item.status !== "resolved" ? { background:"rgba(249,115,22,.1)", color:"#c2410c" } : {}}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display:"flex", gap:"0.4rem" }}>
                          {item.status === "open" && <button className="admin-resolve-btn" title={t("lostFound.markResolved")} onClick={() => resolveLf(item._id)}><CheckCircle size={14} /></button>}
                          <button className="admin-delete-btn" onClick={() => deleteLf(item._id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {lf.length === 0 && <tr><td colSpan={6} style={{ textAlign:"center", color:"var(--text-muted)", padding:"1.5rem" }}>{t("admin.noItems")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── News Management ──────────────────────────── */}
        {!loading && tab === "news" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>{t("admin.allNews")} ({news.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>{t("admin.title2")}</th>
                    <th>{t("admin.category")}</th>
                    <th>{t("admin.author")}</th>
                    <th>{t("admin.featured")}</th>
                    <th>{t("admin.published")}</th>
                    <th>{t("admin.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {news.map(a => (
                    <tr key={a._id}>
                      <td style={{ fontWeight:500 }}>{a.title}</td>
                      <td>{a.category}</td>
                      <td>{a.author}</td>
                      <td>{a.featured ? <CheckCircle size={14} color="#22c55e" /> : <X size={14} color="#9ca3af" />}</td>
                      <td>{new Date(a.publishedAt).toLocaleDateString()}</td>
                      <td><button className="admin-delete-btn" onClick={() => deleteNews(a._id)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                  {news.length === 0 && <tr><td colSpan={6} style={{ textAlign:"center", color:"var(--text-muted)", padding:"1.5rem" }}>{t("admin.noArticles")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
        
        {/* ── User Management ─────────────────────────── */}
        {!loading && tab === "users" && (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>{t("admin.totalUsers")} ({users.length})</h3>
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>{t("profile.fullName")}</th>
                    <th>{t("profile.email")}</th>
                    <th>{t("profile.academicYear")}</th>
                    <th>{t("profile.section")}</th>
                    <th>{t("admin.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td style={{ fontWeight: 500 }}>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.year || "—"} {u.speciality || ""}</td>
                      <td>{u.section || "—"}</td>
                      <td>
                        <span className={`badge ${u.role ? "badge--success" : ""}`}>
                          {u.role || "pending"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
