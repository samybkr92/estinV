import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import Backdrop from "../components/Backdrop.jsx";
import Icon from "../components/Icon.jsx";
import SearchModal from "../components/SearchModal.jsx";
import { ModeSwitch, LangSwitch, AccentButton, AccentPanel } from "../components/ThemeControls.jsx";

const API = import.meta.env.VITE_API_URL || "";

export default function MainLayout() {
  const { user, signOut, isAdmin } = useAuth();
  const { t, isRTL } = useUi();
  const navigate = useNavigate();
  const location = useLocation();

  const [navOpen,     setNavOpen]     = useState(false);
  const [accentsOpen, setAccentsOpen] = useState(false);
  const [notifsOpen,  setNotifsOpen]  = useState(false);
  const [searchOpen,  setSearchOpen]  = useState(false);
  /* Real notifications only — no invented items. */
  const [notifs] = useState([]);
  const [counts, setCounts] = useState({ events: 0, lost: 0, news: 0 });

  /* The rail is an off-canvas drawer on phones — close it on navigation
     and lock the page behind it while it is open. */
  useEffect(() => { setNavOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [navOpen]);

  const displayName = user?.name || "";
  const initials = displayName.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "E";

  /* Live badge counts — only ever show what the backend actually returns. */
  useEffect(() => {
    let alive = true;
    const j = (p) => fetch(`${API}${p}`).then((r) => r.json()).catch(() => null);
    Promise.allSettled([j("/api/events"), j("/api/lost-found?status=open"), j("/api/news")]).then((r) => {
      if (!alive) return;
      const n = (x) => (x.status === "fulfilled" && Array.isArray(x.value) ? x.value.length : 0);
      const upcoming = r[0].status === "fulfilled" && Array.isArray(r[0].value)
        ? r[0].value.filter((e) => new Date(e.datetime).getTime() > Date.now()).length : 0;
      setCounts({ events: upcoming, lost: n(r[1]), news: n(r[2]) });
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "Escape") { setSearchOpen(false); setAccentsOpen(false); setNotifsOpen(false); setNavOpen(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const handleSignOut = () => { signOut(); navigate("/login"); };

  const GROUPS = [
    { title: t("ui.campus"), items: [
      { to: "/",           icon: "home",  label: t("ui.home"), end: true },
      { to: "/dashboard",  icon: "dash",  label: t("nav.dashboard") },
      { to: "/news",       icon: "news",  label: t("nav.news"), badge: counts.news },
    ]},
    { title: t("ui.academic"), items: [
      { to: "/schedule",   icon: "clock", label: t("nav.schedule") },
      { to: "/attendance", icon: "clip",  label: t("nav.attendance") },
      { to: "/events",     icon: "cal",   label: t("nav.events"), badge: counts.events },
    ]},
    { title: t("ui.services"), items: [
      { to: "/lost-found", icon: "box",   label: t("nav.lostFound"), badge: counts.lost },
      { to: "/about",      icon: "info",  label: t("nav.about") },
      ...(isAdmin ? [{ to: "/admin", icon: "shield", label: t("nav.admin") }] : []),
    ]},
  ];

  const semesterLine = [user?.year, user?.section].filter(Boolean).join(" · ");

  return (
    <div className="app-root" dir={isRTL ? "rtl" : "ltr"}>
      <Backdrop />

      <div className={`shell${navOpen ? " nav-open" : ""}`}>
        <div className="rail-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />

        {/* ── SIDEBAR ─────────────────────────────────────── */}
        <aside className={`rail${navOpen ? " is-open" : ""}`}>
          <div className="rail-inner">
            <Link to="/" className="brand-btn" title={t("nav.backToSite")}>
              <div className="brand-tile">E</div>
              <div className="brand-name">
                <span className="brand-word">Estinvents</span>
                <span className="brand-sub">
                  <span className="dot-live" />
                  {semesterLine || t("login.subtitle")}
                </span>
              </div>
            </Link>

            <nav className="nav">
              {GROUPS.map((g) => (
                <div key={g.title} className="nav-group">
                  <div className="nav-group-title">{g.title}</div>
                  {g.items.map((n) => (
                    <NavLink key={n.to} to={n.to} end={n.end} title={n.label}
                      className={({ isActive }) => `nav-btn${isActive ? " is-active" : ""}`}>
                      <span className="nav-tile"><Icon name={n.icon} size={17} /></span>
                      <span className="nav-label">{n.label}</span>
                      {n.badge > 0 && <span className="nav-badge num">{n.badge}</span>}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>

            <div className="rail-foot">
              <Link to="/profile" className="profile-row">
                <div className="profile-av">
                  {user?.picture
                    ? <img src={user.picture} alt="" referrerPolicy="no-referrer" />
                    : initials}
                </div>
                <div className="profile-txt">
                  <span className="profile-name">{displayName || t("nav.profile")}</span>
                  <span className="profile-mail">{user?.email}</span>
                </div>
                <Icon name="chev" size={15} stroke={1.9}
                  style={{ color: "var(--txt3)", transform: isRTL ? "scaleX(-1)" : "none" }} />
              </Link>
              <button type="button" className="rail-signout" onClick={handleSignOut}>
                <Icon name="logout" size={13} /> {t("common.signOut")}
              </button>
            </div>
          </div>
        </aside>

        {/* ── CONTENT COLUMN ──────────────────────────────── */}
        <div className="col">
          <header className="appbar">
            <button type="button" className="appbar-burger" aria-label="Menu"
              aria-expanded={navOpen} onClick={() => setNavOpen((o) => !o)}>
              <Icon name={navOpen ? "x" : "filter"} size={17} stroke={2.1} />
            </button>

            <button type="button" className="searchbtn" onClick={() => setSearchOpen(true)}>
              <Icon name="search" size={15} stroke={2} />
              <span className="lbl">{t("ui.searchHint")}</span>
              <span className="kbd">⌘K</span>
            </button>

            <ModeSwitch />
            <AccentButton onClick={() => setAccentsOpen((o) => !o)} />
            <LangSwitch />

            <button type="button" className="iconbtn" title={t("ui.notifications")}
              onClick={() => setNotifsOpen((o) => !o)}>
              <Icon name="bell" size={15} />
              {notifs.length > 0 && <span className="ping" />}
            </button>

            <Link to="/profile" className="iconbtn appbar-avatar" title={t("nav.profile")}
              style={{ overflow: "hidden", padding: 0 }}>
              {user?.picture
                ? <img src={user.picture} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <span style={{ fontSize: 11.5, fontWeight: 800 }}>{initials}</span>}
            </Link>

            {accentsOpen && <AccentPanel onClose={() => setAccentsOpen(false)} />}
          </header>

          <main className="appmain">
            {notifsOpen && (
              <section className="glass notifbox">
                <div className="center" style={{ marginBottom: 11 }}>
                  <span className="h4" style={{ fontSize: 14, fontWeight: 800 }}>{t("ui.notifications")}</span>
                  {notifs.length > 0 && <span className="nav-badge num">{notifs.length}</span>}
                </div>
                {notifs.length === 0
                  ? <p className="meta" style={{ padding: "6px 2px" }}>{t("ui.noNotifications")}</p>
                  : (
                    <div className="stack-sm">
                      {notifs.map((n) => (
                        <div key={n.id} className="notif-item">
                          <span className="notif-dot" />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700 }}>{n.title}</div>
                            <div className="body" style={{ marginTop: 2, fontSize: 11.5 }}>{n.body}</div>
                            <div className="meta" style={{ marginTop: 3 }}>{n.meta}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
              </section>
            )}

            <Outlet />
          </main>
        </div>
      </div>

      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
    </div>
  );
}
