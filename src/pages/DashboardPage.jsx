import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { CalendarDays, ClipboardCheck, PackageSearch, Clock, ArrowRight, Plus } from "lucide-react";
import { SkeletonCard } from "../components/Skeleton.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function timeLabel(dt, lang) {
  return new Date(dt).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
    day:"numeric", month:"short", hour:"2-digit", minute:"2-digit"
  });
}

function todayStr(lang) {
  return new Date().toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", {
    weekday:"long", day:"numeric", month:"long"
  });
}

function getGreeting(lang) {
  const h = new Date().getHours();
  const key = h < 12 ? "greeting_morning" : h < 18 ? "greeting_afternoon" : "greeting_evening";
  const fr = { greeting_morning:"Bonjour", greeting_afternoon:"Bon après-midi", greeting_evening:"Bonsoir" };
  const en = { greeting_morning:"Good morning", greeting_afternoon:"Good afternoon", greeting_evening:"Good evening" };
  return (lang === "fr" ? fr : en)[key];
}

export default function DashboardPage() {
  const location  = useLocation();
  const { user, isProfessor, isClubMember, isAdmin, isAdministration, canCreateEvent } = useAuth();
  const { t, lang } = useUi();

  const [showIntro,   setShowIntro]   = useState(Boolean(location.state?.fromLogin));
  const [events,      setEvents]      = useState([]);
  const [schedule,    setSchedule]    = useState([]);
  const [attendance,  setAttendance]  = useState([]);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    if (!showIntro) return;
    const ti = setTimeout(() => setShowIntro(false), 2200);
    return () => clearTimeout(ti);
  }, [showIntro]);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    const schedParams = new URLSearchParams();
    if (user?.year)    schedParams.set("year",    user.year);
    if (user?.section) schedParams.set("section", user.section);

    Promise.allSettled([
      fetch(`${API}/api/events`).then(r => r.json()),
      fetch(`${API}/api/schedule?${schedParams}`).then(r => r.json()),
      fetch(`${API}/api/attendance?date=${today}`).then(r => r.json()),
    ]).then(([ev, sc, att]) => {
      if (ev.status  === "fulfilled" && Array.isArray(ev.value))  {
        const cutoff = Date.now() - 24*3600000;
        setEvents(ev.value.filter(e => new Date(e.datetime).getTime() > cutoff).slice(0, 4));
      }
      if (sc.status  === "fulfilled" && Array.isArray(sc.value))  setSchedule(sc.value);
      if (att.status === "fulfilled" && Array.isArray(att.value)) setAttendance(att.value.slice(0, 4));
    }).finally(() => setLoading(false));
  }, [user?.year, user?.section]);

  const firstName  = user?.name?.split(" ")[0] || (lang === "fr" ? "là" : "there");
  const todayDow   = (new Date().getDay() + 6) % 7; // Mon=0
  const todaySlots = schedule
    .filter(s => s.dayOfWeek === todayDow && !s.cancelled)
    .sort((a,b) => a.startTime.localeCompare(b.startTime));

  const roleColor = isAdmin || isAdministration ? "#ef4444" : isProfessor ? "#6366f1" : isClubMember ? "#f97316" : "var(--primary)";
  const roleBg    = roleColor + "18";
  const roleLabel = t(`roles.${user?.role || "student"}`);

  const quickNav = [
    { to:"/schedule",   icon:Clock,          label:t("nav.schedule"),   desc: user?.year && user?.section ? `${user.year} · ${user.section}` : lang==="fr"?"Voir l'emploi du temps":"View timetable", color:"#0ea5e9" },
    { to:"/events",     icon:CalendarDays,   label:t("nav.events"),     desc: `${events.length} ${lang==="fr"?"à venir":"upcoming"}`, color:"#22c55e" },
    { to:"/attendance", icon:ClipboardCheck, label:t("nav.attendance"), desc: `${attendance.length} ${lang==="fr"?"aujourd'hui":"today"}`, color:"#f97316" },
    { to:"/lost-found", icon:PackageSearch,  label:t("nav.lostFound"),  desc: lang==="fr"?"Signaler ou consulter":"Report or browse", color:"#6366f1" },
  ];

  return (
    <>
      {showIntro && (
        <div className="intro-overlay">
          <div className="intro-orb"><span className="intro-logo-letter">E</span></div>
          <p className="intro-text intro-text--personalized">{lang==="fr"?`Bienvenue, ${firstName}`:`Welcome, ${firstName}`}</p>
          <p className="intro-text intro-text--sub">{lang==="fr"?"Chargement de votre espace campus…":"Loading your campus workspace…"}</p>
        </div>
      )}

      <div className="db-page">
        {/* ── Hero ──────────────────────────────────────── */}
        <div className="db-hero">
          <div className="db-hero-left">
            <div className="db-hero-role" style={{ background:roleBg, color:roleColor }}>
              {roleLabel}
            </div>
            <h1 className="db-hero-title">{getGreeting(lang)}, {firstName}.</h1>
            <p className="db-hero-date">{todayStr(lang)}</p>
          </div>
          <div className="db-hero-right">
            {canCreateEvent && (
              <Link to="/events" className="btn-primary" style={{ textDecoration:"none", display:"inline-flex" }}>
                <Plus size={14} /> {t("events.createEvent")}
              </Link>
            )}
            {(isProfessor || isAdministration) && (
              <Link to="/attendance" className="btn-primary"
                style={{ textDecoration:"none", display:"inline-flex", background:"#6366f1", boxShadow:"0 6px 20px rgba(99,102,241,.3)" }}>
                <ClipboardCheck size={14} /> {t("attendance.addRecord")}
              </Link>
            )}
          </div>
        </div>

        {/* ── Quick nav ─────────────────────────────────── */}
        <div className="db-quicknav">
          {quickNav.map(card => (
            <Link key={card.to} to={card.to} className="db-quicknav-card" style={{"--card-color": card.color}}>
              <div className="db-quicknav-icon"><card.icon size={19} /></div>
              <div className="db-quicknav-text">
                <span className="db-quicknav-label">{card.label}</span>
                <span className="db-quicknav-desc">{card.desc}</span>
              </div>
              <ArrowRight size={14} className="db-quicknav-arrow" />
            </Link>
          ))}
        </div>

        {/* ── Widgets ───────────────────────────────────── */}
        <div className="db-grid">
          {/* Today's Schedule */}
          <div className="card db-widget">
            <div className="card-header">
              <div>
                <h3 className="card-title">{t("dashboard.todaySchedule")}</h3>
                <p className="card-subtitle">
                  {user?.year && user?.section ? `${user.year} · ${user.section}` : ""}
                </p>
              </div>
              <Link to="/schedule" className="link-quiet">{lang==="fr"?"Voir tout":"View all"}</Link>
            </div>
            {loading ? <SkeletonCard lines={3} /> : todaySlots.length === 0
              ? <div className="db-empty"><Clock size={26}/><p>{t("dashboard.noClasses")}</p></div>
              : <ul className="schedule-list">
                  {todaySlots.slice(0,4).map(slot => (
                    <li key={slot._id} className="schedule-item">
                      <p className="schedule-time">{slot.startTime} – {slot.endTime}</p>
                      <p className="schedule-title">{slot.course}</p>
                      <p className="schedule-meta">
                        {slot.room} · {slot.professor}
                        {" · "}<span className="sched-type-tag"
                          style={{ background: slot.type==="tp"?"#f9731618":slot.type==="td"?"#6366f118":"#0ea5e918",
                                   color:      slot.type==="tp"?"#f97316":slot.type==="td"?"#6366f1":"#0ea5e9" }}>
                          {slot.type?.toUpperCase()}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
            }
          </div>

          {/* Upcoming Events */}
          <div className="card db-widget">
            <div className="card-header">
              <div>
                <h3 className="card-title">{t("dashboard.upcomingEvents")}</h3>
                <p className="card-subtitle">{lang==="fr"?"Activités du campus":"Campus activities"}</p>
              </div>
              <Link to="/events" className="link-quiet">{lang==="fr"?"Voir tout":"View all"}</Link>
            </div>
            {loading ? <SkeletonCard lines={3} /> : events.length === 0
              ? <div className="db-empty"><CalendarDays size={26}/><p>{t("dashboard.noEvents")}</p></div>
              : <ul className="db-events-list">
                  {events.map(ev => (
                    <li key={ev._id} className="db-event-item">
                      <div className="db-event-dot" style={{ background:
                        ev.kind==="workshop"?"#0ea5e9":ev.kind==="conference"?"#6366f1":
                        ev.kind==="sports"?"#22c55e":ev.kind==="academic"?"#f97316":"var(--primary)" }}/>
                      <div className="db-event-info">
                        <p className="list-primary">{ev.title}</p>
                        <p className="list-secondary">{ev.location} · {timeLabel(ev.datetime, lang)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
            }
          </div>

          {/* Faculty Status */}
          <div className="card db-widget">
            <div className="card-header">
              <div>
                <h3 className="card-title">{t("dashboard.facultyStatus")}</h3>
                <p className="card-subtitle">{lang==="fr"?"Présence du jour":"Today's presence"}</p>
              </div>
              <span className="badge badge--success">{t("dashboard.liveLabel")}</span>
            </div>
            {loading ? <SkeletonCard lines={3} /> : attendance.length === 0
              ? <div className="db-empty"><ClipboardCheck size={26}/><p>{t("dashboard.noAttendance")}</p></div>
              : <ul className="list-vertical">
                  {attendance.map(rec => (
                    <li key={rec._id} className="list-vertical-item">
                      <div className={`avatar-circle avatar-circle--${
                        rec.status==="present"?"green":rec.status==="delayed"?"amber":"red"}`}/>
                      <div className="list-vertical-text">
                        <p className="list-primary">{rec.professorName}</p>
                        <p className="list-secondary">{rec.course || rec.department || "—"}</p>
                      </div>
                      <span className={`status-dot status-dot--${rec.status}`}>
                        {rec.status==="present" ? (lang==="fr"?"Présent":"Present")
                         : rec.status==="delayed" ? (lang==="fr"?`En retard${rec.delayMinutes?` +${rec.delayMinutes}m`:""}`:
                                                      `Delayed${rec.delayMinutes?` +${rec.delayMinutes}m`:""}`)
                         : (lang==="fr"?"Annulé":"Cancelled")}
                      </span>
                    </li>
                  ))}
                </ul>
            }
            <Link to="/attendance" className="link-quiet">
              {lang==="fr"?"Tableau complet":"Full attendance board"}
            </Link>
          </div>
        </div>

        {/* ── Lost & Found Banner ────────────────────────── */}
        <div className="card" style={{ display:"flex", alignItems:"center", gap:"1.2rem", flexWrap:"wrap" }}>
          <PackageSearch size={30} color="var(--primary)" />
          <div>
            <h3 className="card-title">{t("dashboard.lostFoundBanner")}</h3>
            <p className="card-subtitle">{t("dashboard.lostFoundBannerSub")}</p>
          </div>
          <Link to="/lost-found" className="btn-primary"
            style={{ marginLeft:"auto", textDecoration:"none", whiteSpace:"nowrap" }}>
            {t("dashboard.goToLostFound")}
          </Link>
        </div>
      </div>
    </>
  );
}
