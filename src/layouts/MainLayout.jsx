import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import SearchModal from "../components/SearchModal.jsx";
import AccentPicker from "../components/AccentPicker.jsx";
import {
  LayoutDashboard, CalendarDays, ClipboardCheck, Newspaper,
  Info, Search, Bell, Menu, X, PackageSearch, Clock, User, ArrowLeft, ArrowRight,
  Sun, Moon, Cloudy, Globe, LogOut, ChevronDown, ShieldAlert,
} from "lucide-react";

/* ── Professional SVG Logo ─────────────────────────────── */
function EstinLogo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
      <rect width="40" height="40" rx="10" fill="var(--primary)"/>
      {/* Graduation cap */}
      <path d="M20 11L8 17l12 6 12-6-12-6z" fill="white" opacity="0.95"/>
      <path d="M14 20.5v5c0 0 2.5 2.5 6 2.5s6-2.5 6-2.5v-5L20 23l-6-2.5z" fill="white" opacity="0.8"/>
      <rect x="30" y="17" width="2" height="6" rx="1" fill="white" opacity="0.7"/>
      <circle cx="31" cy="24" r="1.5" fill="white" opacity="0.7"/>
    </svg>
  );
}

export default function MainLayout() {
  const { user, signOut, isProfessor, isClubMember, isAdministration, isAdmin } = useAuth();
  const { t, theme, setTheme, lang, setLang, isRTL } = useUi();
  const navigate = useNavigate();

  const displayName = user?.name || "";
  const firstName   = displayName.split(" ")[0] || (lang === "ar" ? "هناك" : "là");
  const initials    = displayName.split(" ").filter(Boolean).map(p=>p[0]).slice(0,2).join("").toUpperCase() || "E";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [langOpen,    setLangOpen]    = useState(false);
  const [searchOpen,  setSearchOpen]  = useState(false);
  // Real notifications only — starts empty, no fake data
  const [notifs, setNotifs] = useState([]);

  const notifRef = useRef(null);
  const langRef  = useRef(null);

  useEffect(() => {
    const h = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (langRef.current  && !langRef.current.contains(e.target))  setLangOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  useEffect(() => {
    const h = (e) => { if ((e.ctrlKey||e.metaKey) && e.key==="k") { e.preventDefault(); setSearchOpen(true); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const handleNotifClick = (id, href) => {
    setNotifs(cur => cur.map(n => n.id===id ? {...n,unread:false} : n));
    setNotifOpen(false);
    if (href) navigate(href);
  };

  const handleSignOut = () => { signOut(); navigate("/login"); };
  const unread = notifs.filter(n=>n.unread).length;

  const themeIcon = theme === "dark" ? <Moon size={15}/> : theme === "grey" ? <Cloudy size={15}/> : <Sun size={15}/>;
  const themeNext = theme === "light" ? "dark" : theme === "dark" ? "grey" : "light";
  const themeTitle = theme === "light" ? t("themes.dark") : theme === "dark" ? t("themes.grey") : t("themes.light");

  const roleBadgeClass =
    isAdmin || isAdministration ? "role-badge--admin" :
    isProfessor  ? "role-badge--prof"    :
    isClubMember ? "role-badge--club"    :
    "role-badge--student";

  const NavItem = ({ to, icon:Icon, label }) => (
    <NavLink to={to}
      className={({isActive})=>`sidebar-link${isActive?" sidebar-link--active":""}`}
      onClick={()=>setSidebarOpen(false)}>
      <Icon size={15}/><span>{label}</span>
    </NavLink>
  );

  const LANGS = [
    { code:"fr", label:"Français" },
    { code:"en", label:"English" },
    { code:"ar", flag:"🇩🇿", label:"العربية" },
  ];

  return (
    <div className={`app-shell dashboard-shell dot-grid-bg${sidebarOpen?" sidebar-is-open":""}`} dir={isRTL ? "rtl" : "ltr"}>
      {sidebarOpen && <div className="sidebar-overlay" onClick={()=>setSidebarOpen(false)}/>}

      {/* ── SIDEBAR ──────────────────────────────────────── */}
      <aside className={`sidebar${sidebarOpen?" sidebar--open":""}`}>
        <div className="sidebar-header">
          <Link to="/" className="brand brand-link">
            <EstinLogo size={32} />
            <span className="brand-text">Estinvents</span>
          </Link>
          <Link to="/" className="sidebar-back-link" style={{ display: "flex", alignItems: "center", gap: ".3rem" }}>
            {isRTL ? <ArrowRight size={13} /> : <ArrowLeft size={13} />}
            {t("nav.backToSite")}
          </Link>
        </div>

        <div className="sidebar-profile">
          <div className="sidebar-avatar">
            {user?.picture
              ? <img src={user.picture} alt={firstName} referrerpolicy="no-referrer"/>
              : (initials)
            }
          </div>
          <div>
            <p className="sidebar-profile-name">{firstName}</p>
            <span className={`role-badge ${roleBadgeClass}`}>{t(`roles.${user?.role||"student"}`)}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-section-label">{t("nav.mainMenu")}</span>
          <NavItem to="/dashboard"  icon={LayoutDashboard} label={t("nav.dashboard")} />
          <NavItem to="/events"     icon={CalendarDays}    label={t("nav.events")} />
          <NavItem to="/schedule"   icon={Clock}           label={t("nav.schedule")} />
          <NavItem to="/attendance" icon={ClipboardCheck}  label={t("nav.attendance")} />
          <NavItem to="/lost-found" icon={PackageSearch}   label={t("nav.lostFound")} />
          <NavItem to="/news"       icon={Newspaper}       label={t("nav.news")} />
          <NavItem to="/about"      icon={Info}            label={t("nav.about")} />
          {isAdmin && <NavItem to="/admin" icon={ShieldAlert} label={t("nav.admin")} />}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-label">{t("nav.profile")}</span>
          <NavLink to="/profile" className={({isActive})=>`sidebar-small-link${isActive?" sidebar-small-link--active":""}`}>
            <User size={13}/> {t("nav.profile")}
          </NavLink>
          <button className="sidebar-small-link sidebar-small-link--signout" onClick={handleSignOut}>
            <LogOut size={13}/> {t("common.signOut")}
          </button>
        </div>
      </aside>

      {/* ── MAIN ─────────────────────────────────────────── */}
      <div className="dashboard-main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="topbar-hamburger" onClick={()=>setSidebarOpen(o=>!o)}>
              {sidebarOpen ? <X size={20}/> : <Menu size={20}/>}
            </button>
            <div>
              <h1 className="topbar-title">{t("layout.topbarWelcome",{name:firstName})}</h1>
              <p className="topbar-subtitle topbar-subtitle--hide-mobile">{t("layout.topbarSubtitle")}</p>
            </div>
          </div>

          <div className="topbar-right">
            {/* Search */}
            <button className="topbar-search-btn" onClick={()=>setSearchOpen(true)} title="Ctrl+K">
              <Search size={13} className="topbar-search-svg"/>
              <span className="topbar-search-placeholder">{t("layout.searchPlaceholder")}</span>
              <kbd className="topbar-search-kbd">Ctrl K</kbd>
            </button>

            {/* Accent colour */}
            <AccentPicker/>

            {/* Theme cycle */}
            <button className="topbar-icon-btn" onClick={()=>setTheme(themeNext)} title={themeTitle}>
              {themeIcon}
            </button>

            {/* Language */}
            <div ref={langRef} style={{position:"relative"}}>
              <button className="topbar-icon-btn topbar-lang-btn" onClick={()=>setLangOpen(o=>!o)}>
                <Globe size={14}/>
                <span className="topbar-lang-label">{lang.toUpperCase()}</span>
                <ChevronDown size={10}/>
              </button>
              {langOpen && (
                <div className="topbar-dropdown topbar-dropdown--mobile-centered">
                  {LANGS.map(({code,label})=>(
                    <button key={code}
                      className={`topbar-dropdown-item${lang===code?" topbar-dropdown-item--active":""}`}
                      onClick={()=>{setLang(code);setLangOpen(false);}}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications — real only, starts empty */}
            <div ref={notifRef} style={{position:"relative"}}>
              <button className="topbar-icon-btn topbar-notif-btn" onClick={()=>setNotifOpen(o=>!o)}>
                <Bell size={15}/>
                {unread > 0 && <span className="topbar-badge">{unread}</span>}
              </button>
              {notifOpen && (
                <div className="topbar-notifications topbar-notifications--mobile-centered">
                  <div className="topbar-notifications-header">
                    <span>
                      {lang==="ar" ? "الإشعارات" : lang==="fr" ? "Notifications" : "Notifications"}
                    </span>
                    {unread > 0 && <span className="topbar-notifications-count">{unread}</span>}
                  </div>
                  {notifs.length === 0 ? (
                    <p style={{ textAlign:"center", color:"var(--text-muted)", fontSize:".82rem", padding:"1.5rem .5rem" }}>
                      {lang==="ar" ? "لا توجد إشعارات" : lang==="fr" ? "Aucune notification" : "No notifications"}
                    </p>
                  ) : (
                    <ul className="topbar-notifications-list">
                      {notifs.map(item=>(
                        <li key={item.id}
                          className={`topbar-notification${item.unread?" topbar-notification--unread":""}`}
                          role="button" tabIndex={0}
                          onClick={()=>handleNotifClick(item.id,item.href)}>
                          <p className="topbar-notification-title">{item.title}</p>
                          <p className="topbar-notification-body">{item.body}</p>
                          <p className="topbar-notification-meta">{item.meta}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Avatar */}
            <Link to="/profile" className="topbar-avatar" title={t("nav.profile")}>
              {user?.picture
                ? <img src={user.picture} alt={firstName} className="topbar-avatar-img" referrerpolicy="no-referrer"/>
                : initials
              }
            </Link>
          </div>
        </header>

        <main className="dashboard-content"><Outlet/></main>
      </div>

      {searchOpen && <SearchModal onClose={()=>setSearchOpen(false)}/>}
    </div>
  );
}
