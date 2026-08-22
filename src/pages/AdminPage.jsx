import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { locale } from "../hooks/useNow.js";
import { SkeletonTable } from "../components/Skeleton.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Icon from "../components/Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";

const getJson = (path) => fetch(`${API}${path}`).then((r) => r.json()).catch(() => []);

export default function AdminPage() {
  const { user, isAdmin } = useAuth();
  const { t, lang } = useUi();
  const navigate = useNavigate();

  const [events,  setEvents]  = useState([]);
  const [lf,      setLf]      = useState([]);
  const [news,    setNews]    = useState([]);
  const [users,   setUsers]   = useState([]);
  const [attCount,setAttCount]= useState(0);
  const [tab,     setTab]     = useState("overview");
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind, id }

  useEffect(() => { if (!isAdmin) navigate("/dashboard", { replace: true }); }, [isAdmin, navigate]);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      getJson("/api/events"), getJson("/api/lost-found"), getJson("/api/news"),
      getJson("/api/admin/users"), getJson("/api/attendance"),
    ]).then(([evData, lfData, newsData, userData, attData]) => {
      setEvents(Array.isArray(evData) ? evData : []);
      setLf(Array.isArray(lfData) ? lfData : []);
      setNews(Array.isArray(newsData) ? newsData : []);
      setUsers(Array.isArray(userData) ? userData : []);
      setAttCount(Array.isArray(attData) ? attData.length : 0);
      setUpdated(Date.now());
    }).finally(() => setLoading(false));
  }, [isAdmin]);

  const doDelete = async () => {
    if (!confirm) return;
    const { kind, id } = confirm;
    const path = kind === "event" ? "/api/events" : kind === "lf" ? "/api/lost-found" : "/api/news";
    const q = `?requesterEmail=${encodeURIComponent(user?.email || "")}&requesterRole=${user?.role || ""}`;
    try { await fetch(`${API}${path}/${id}${q}`, { method: "DELETE" }); } catch {}
    if (kind === "event") setEvents((p) => p.filter((x) => x._id !== id));
    if (kind === "lf")    setLf((p) => p.filter((x) => x._id !== id));
    if (kind === "news")  setNews((p) => p.filter((x) => x._id !== id));
    setConfirm(null);
  };

  const resolveLf = async (id) => {
    try {
      await fetch(`${API}/api/lost-found/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved", autoResolve: true }),
      });
    } catch {}
    setLf((p) => p.map((i) => (i._id === id ? { ...i, status: "resolved" } : i)));
  };

  const openItems = lf.filter((i) => i.status !== "resolved");
  const upcoming  = events.filter((e) => new Date(e.datetime).getTime() > Date.now());

  const STATS = [
    { key: "users",  icon: "users", label: t("admin.totalUsers"),      value: users.length,  sub: `${users.filter((u) => u.role === "student").length} ${t("roles.student")}`, pct: 100 },
    { key: "events", icon: "cal",   label: t("admin.events"),          value: events.length, sub: `${upcoming.length} ${t("common.upcoming")}`, pct: events.length ? Math.round((upcoming.length / events.length) * 100) : 0 },
    { key: "att",    icon: "clip",  label: t("admin.attendanceLogs"),  value: attCount,      sub: t("dashboard.liveLabel"), pct: 100 },
    { key: "lf",     icon: "box",   label: t("admin.openLostFound"),   value: openItems.length, sub: `${lf.length} ${t("common.all")}`, pct: lf.length ? Math.round((openItems.length / lf.length) * 100) : 0 },
  ];

  const TABS = [
    { key: "overview",  label: t("admin.overview") },
    { key: "events",    label: t("admin.events") },
    { key: "lostfound", label: t("admin.lostFound") },
    { key: "news",      label: t("admin.news") },
    { key: "users",     label: t("admin.totalUsers") },
  ];

  const health = useMemo(() => {
    const resolvedPct = lf.length ? Math.round(((lf.length - openItems.length) / lf.length) * 100) : 0;
    const featuredPct = news.length ? Math.round((news.filter((n) => n.featured).length / news.length) * 100) : 0;
    const upcomingPct = events.length ? Math.round((upcoming.length / events.length) * 100) : 0;
    return [
      { label: t("lostFound.markResolved"), pct: resolvedPct },
      { label: t("news.featured"),          pct: featuredPct },
      { label: t("common.upcoming"),        pct: upcomingPct },
    ];
  }, [lf, news, events, openItems.length, upcoming.length, t]);

  if (!isAdmin) return null;

  const when = (dt) => (dt ? new Date(dt).toLocaleString(locale(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

  const Row = ({ icon, title, meta, badge, badgeCls, actions }) => (
    <li className="lrow">
      <span className="itile itile--sm"><Icon name={icon} size={15} /></span>
      <span className="lrow-main">
        <span className="lrow-title">{title}</span>
        <span className="lrow-meta num">{meta}</span>
      </span>
      {badge && <span className={`tag ${badgeCls || ""}`}>{badge}</span>}
      {actions}
    </li>
  );

  return (
    <>
      {/* ── Header ─────────────────────────────────────────── */}
      <section className="glass card">
        <div className="spread">
          <div className="center" style={{ minWidth: 0 }}>
            <span className="itile itile--accent itile--lg"><Icon name="shield" size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">{t("admin.title")}</h2>
              <p className="meta" style={{ marginTop: 3 }}>{t("ui.adminSub")}</p>
            </div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="meta num" style={{ alignSelf: "center" }}>
              {updated ? `${t("ui.lastUpdate")} ${new Date(updated).toLocaleTimeString(locale(lang), { hour: "2-digit", minute: "2-digit" })}` : ""}
            </span>
          </div>
        </div>

        <div className="pill-row" style={{ marginTop: 16 }}>
          {TABS.map((x) => (
            <button key={x.key} type="button" className={`pill${tab === x.key ? " is-on" : ""}`} onClick={() => setTab(x.key)}>{x.label}</button>
          ))}
        </div>
      </section>

      {/* ── Stat cards ─────────────────────────────────────── */}
      <div className="grid grid-4">
        {STATS.map((s) => (
          <div key={s.key} className="stat">
            <div className="spread" style={{ gap: 8 }}>
              <span className="itile itile--sm"><Icon name={s.icon} size={15} /></span>
              <span className="tag tag--accent num">{s.sub}</span>
            </div>
            <span className="stat-val num">{s.value}</span>
            <span className="stat-lbl">{s.label}</span>
            <div className="bar-track"><div className="bar-fill" style={{ width: `${s.pct}%` }} /></div>
          </div>
        ))}
      </div>

      {loading ? (
        <section className="glass card"><SkeletonTable rows={6} cols={4} /></section>
      ) : tab === "overview" ? (
        <div className="grid grid-side">
          <section className="glass card">
            <div className="card-head card-head--tight">
              <h3 className="h3">{t("admin.recentEvents")}</h3>
              <span className="micro num">{events.length}</span>
            </div>
            {events.length === 0 ? <p className="meta">{t("admin.noEvents")}</p> : (
              <ul className="stack-sm">
                {events.slice(0, 7).map((e) => (
                  <Row key={e._id} icon="cal" title={e.title} meta={`${e.location} · ${when(e.datetime)}`}
                    badge={e.kind} actions={
                      <span className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                        <button type="button" className="xbtn" onClick={() => setConfirm({ kind: "event", id: e._id })}><Icon name="trash" size={13} /></button>
                      </span>
                    } />
                ))}
              </ul>
            )}
          </section>

          <div className="stack stack--fill">
            <section className="glass card">
              <h3 className="h3" style={{ marginBottom: 14 }}>{t("ui.moderation")}</h3>
              <div className="grid grid-3" style={{ gap: 10 }}>
                {[
                  { l: t("admin.openLostFound"), v: openItems.length },
                  { l: t("admin.news"),          v: news.length },
                  { l: t("admin.events"),        v: upcoming.length },
                ].map((x) => (
                  <div key={x.l} style={{ textAlign: "center" }}>
                    <div className="num" style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-1px" }}>{x.v}</div>
                    <div className="micro" style={{ marginTop: 3 }}>{x.l}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="glass card">
              <h3 className="h3" style={{ marginBottom: 14 }}>{t("ui.health")}</h3>
              <div className="stack-sm">
                {health.map((h) => (
                  <div key={h.label}>
                    <div className="spread" style={{ marginBottom: 5 }}>
                      <span className="meta2">{h.label}</span>
                      <span className="meta num">{h.pct}%</span>
                    </div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${h.pct}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <section className="glass card">
          <div className="card-head card-head--tight">
            <h3 className="h3">{TABS.find((x) => x.key === tab)?.label}</h3>
            <span className="micro num">
              {tab === "events" ? events.length : tab === "lostfound" ? lf.length : tab === "news" ? news.length : users.length}
            </span>
          </div>

          {tab === "events" && (events.length === 0 ? <p className="meta">{t("admin.noEvents")}</p> : (
            <ul className="stack-sm">
              {events.map((e) => (
                <Row key={e._id} icon="cal" title={e.title} meta={`${e.location} · ${when(e.datetime)} · ${(e.registrations || []).length} ${t("admin.registered")}`}
                  badge={e.kind} actions={
                    <button type="button" className="xbtn" onClick={() => setConfirm({ kind: "event", id: e._id })}><Icon name="trash" size={13} /></button>
                  } />
              ))}
            </ul>
          ))}

          {tab === "lostfound" && (lf.length === 0 ? <p className="meta">{t("admin.noItems")}</p> : (
            <ul className="stack-sm">
              {lf.map((i) => (
                <Row key={i._id} icon="box" title={i.title} meta={`${i.category} · ${i.location || "—"} · ${i.contactEmail}`}
                  badge={i.status === "resolved" ? t("ui.resolvedShort") : (i.type === "lost" ? t("lostFound.lost") : t("lostFound.found"))}
                  badgeCls={i.status === "resolved" ? "tag--green" : i.type === "lost" ? "tag--red" : "tag--blue"}
                  actions={
                    <span className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                      {i.status !== "resolved" && (
                        <button type="button" className="xbtn" title={t("lostFound.markResolved")} onClick={() => resolveLf(i._id)}><Icon name="check" size={13} /></button>
                      )}
                      <button type="button" className="xbtn" onClick={() => setConfirm({ kind: "lf", id: i._id })}><Icon name="trash" size={13} /></button>
                    </span>
                  } />
              ))}
            </ul>
          ))}

          {tab === "news" && (news.length === 0 ? <p className="meta">{t("admin.noArticles")}</p> : (
            <ul className="stack-sm">
              {news.map((n) => (
                <Row key={n._id} icon="news" title={n.title} meta={`${n.author} · ${when(n.createdAt)}`}
                  badge={n.featured ? t("news.featured") : n.category}
                  badgeCls={n.featured ? "tag--accent" : ""}
                  actions={
                    <button type="button" className="xbtn" onClick={() => setConfirm({ kind: "news", id: n._id })}><Icon name="trash" size={13} /></button>
                  } />
              ))}
            </ul>
          ))}

          {tab === "users" && (users.length === 0 ? <p className="meta">{t("ui.none")}</p> : (
            <ul className="stack-sm">
              {users.map((u) => (
                <li key={u._id || u.email} className="lrow">
                  <span className="avi" style={{ background: "var(--accent)", color: "var(--onac)" }}>
                    {(u.name || "?").split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("").toUpperCase()}
                  </span>
                  <span className="lrow-main">
                    <span className="lrow-title">{u.name}</span>
                    <span className="lrow-meta">{u.email}</span>
                  </span>
                  <span className="tag">{t(`roles.${u.role || "student"}`)}</span>
                </li>
              ))}
            </ul>
          ))}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirm)} danger
        title={t("common.delete")} confirmLabel={t("common.delete")}
        onConfirm={doDelete} onCancel={() => setConfirm(null)}
      />
    </>
  );
}
