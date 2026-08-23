import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi, rgba } from "../context/UiContext.jsx";
import { useNow, pad, longDate } from "../hooks/useNow.js";
import Backdrop from "../components/Backdrop.jsx";
import Icon from "../components/Icon.jsx";
import AccentPicker from "../components/AccentPicker.jsx";
import { ModeSwitch, LangSwitch } from "../components/ThemeControls.jsx";

const API = import.meta.env.VITE_API_URL || "";
const TEAM_FIRST = ["Samy", "Oussama", "Bilal", "Islem", "Redha", "Safouan"];

/* Three tinted "traffic light" dots on each floating preview card. */
function Dots() {
  return (
    <div style={{ display: "flex", gap: 5 }}>
      {["#F04444", "#F59E0B", "#22C55E"].map((c) => (
        <span key={c} style={{ width: 7, height: 7, borderRadius: "50%", background: c }} />
      ))}
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const { t, lang, isRTL, accentHex } = useUi();
  const now = useNow();

  const [schedule, setSchedule] = useState([]);
  const [events,   setEvents]   = useState([]);

  useEffect(() => {
    const j = (p) => fetch(`${API}${p}`).then((r) => r.json()).catch(() => null);
    Promise.allSettled([j("/api/schedule"), j("/api/events")]).then(([sc, ev]) => {
      const arr = (x) => (x.status === "fulfilled" && Array.isArray(x.value) ? x.value : []);
      setSchedule(arr(sc));
      setEvents(arr(ev).filter((e) => new Date(e.datetime).getTime() > Date.now()));
    });
  }, []);

  const d = new Date(now);
  const clockTime = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const clockSecs = pad(d.getSeconds());

  /* Rooms tracked + events are live; students / specialities / founding year
     are institutional facts, the same ones the About page already states. */
  const roomsTracked = useMemo(
    () => new Set(schedule.map((s) => s.room).filter(Boolean)).size,
    [schedule]
  );

  const HERO_STATS = [
    { value: "1 400+", label: lang === "fr" ? "Étudiants" : lang === "ar" ? "طالب" : "Students" },
    { value: "3",      label: lang === "fr" ? "Spécialités" : lang === "ar" ? "تخصصات" : "Specialities" },
    { value: String(roomsTracked || 0), label: lang === "fr" ? "Salles" : lang === "ar" ? "قاعة" : "Rooms" },
    { value: String(events.length),     label: lang === "fr" ? "Événements" : lang === "ar" ? "فعالية" : "Events" },
  ];

  const STAT_BAND = [
    { value: "1 400+", label: lang === "fr" ? "Étudiants actifs" : lang === "ar" ? "طالب نشط" : "Active students", tone: "#4C8DFF", icon: "user" },
    { value: String(roomsTracked || 0), label: lang === "fr" ? "Salles suivies" : lang === "ar" ? "قاعة متابعة" : "Rooms tracked", tone: "#22C55E", icon: "doc" },
    { value: String(events.length), label: t("nav.events"), tone: "#8B7BFF", icon: "cal" },
    { value: "2018", label: lang === "fr" ? "ESTIN fondée" : lang === "ar" ? "تأسست ESTIN" : "ESTIN founded", tone: accentHex, icon: "shield" },
  ];

  const ECO_CARDS = [
    { to: "/schedule",   icon: "clock", tone: "#4C8DFF", title: t("nav.schedule"),  featured: true,
      text: lang === "fr" ? "Votre semaine, salle par salle — mise à jour en direct."
          : lang === "ar" ? "أسبوعك، قاعة بقاعة — تحديث مباشر." : "Your week, room by room — updated live." },
    { to: "/attendance", icon: "clip",  tone: "#22C55E", title: t("nav.attendance"),
      text: lang === "fr" ? "Présence des enseignants, retards, annulations."
          : lang === "ar" ? "حضور الأساتذة والتأخير والإلغاء." : "Faculty attendance, delays, cancellations." },
    { to: "/events",     icon: "cal",   tone: "#8B7BFF", title: t("nav.events"),
      text: lang === "fr" ? "Ateliers, conférences, clubs et tournois."
          : lang === "ar" ? "ورشات ومؤتمرات وأندية ومنافسات." : "Workshops, talks, clubs and tournaments." },
    { to: "/lost-found", icon: "box",   tone: "#F59E0B", title: t("nav.lostFound"),
      text: lang === "fr" ? "Signalez une perte, retrouvez ce qui a été déposé."
          : lang === "ar" ? "أبلغ عن فقدان واسترجع ما تم إيداعه." : "Report a loss, recover what was handed in." },
  ];

  const previewGrid = Array.from({ length: 15 }, (_, i) => ([3, 7, 11].includes(i) ? "var(--accent)" : "var(--chip)"));
  const arrowFlip = { transform: isRTL ? "scaleX(-1)" : "none" };

  return (
    <div className="app-root" dir={isRTL ? "rtl" : "ltr"}>
      <Backdrop />

      <div className="public">
        {/* ── Header ────────────────────────────────────────── */}
        <header className="pubbar">
          <div className="center" style={{ gap: 10 }}>
            <span className="pubbar-tile">E</span>
            <span style={{ fontSize: 14.5, fontWeight: 800, letterSpacing: "-.4px" }}>Estinvents</span>
            <span className="tag">{t("ui.boardTag")}</span>
          </div>
          <div className="center" style={{ marginInlineStart: "auto", gap: 8, flexWrap: "wrap" }}>
            <ModeSwitch compact />
            <AccentPicker compact />
            <LangSwitch compact />
            {user ? (
              <Link to="/dashboard" className="btn btn--sm btn--accent">
                {t("nav.dashboard")}
                <Icon name="arrow" size={14} stroke={2.3} style={arrowFlip} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn--sm btn--ghost">{t("ui.signup")}</Link>
                <Link to="/login" className="btn btn--sm btn--accent">
                  {t("ui.enter")}
                  <Icon name="arrow" size={14} stroke={2.3} style={arrowFlip} />
                </Link>
              </>
            )}
          </div>
        </header>

        {/* ── Hero ──────────────────────────────────────────── */}
        <section className="glass hero">
          <div className="row" style={{ gap: "clamp(16px,2.4vw,32px)", alignItems: "center" }}>
            {/* Left */}
            <div className="hero-main">
              <span className="tag">
                <span className="dot-live dot-live--pulse" />{t("ui.campusOpen")}
              </span>

              <div style={{ marginTop: 10, display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                <span className="clock-hero num">{clockTime}</span>
                <span className="clock-secs num">{clockSecs}</span>
              </div>
              <p className="meta2" style={{ marginTop: 8 }}>{longDate(now, lang)} · ESTIN Amizour, Béjaïa</p>

              <h1 className="h1" style={{ marginTop: "clamp(10px,1.4vw,16px)", maxWidth: 480 }}>
                {t("landing.heroTitle")} <span className="grad-txt">{t("landing.heroTitleSpan").trim()}</span>
              </h1>
              <p className="body" style={{ marginTop: 9, maxWidth: 420 }}>{t("landing.heroSub")}</p>

              <div className="row" style={{ marginTop: 14, gap: 18 }}>
                {HERO_STATS.map((s) => (
                  <div key={s.label} className="hero-stat">
                    <b className="num">{s.value}</b>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — three tilted preview cards */}
            <div className="hero-preview" aria-hidden="true">
              <div className="hero-preview-stage">
                <span className="hero-preview-glow" />

                <div className="pcard" style={{ top: 8, insetInlineStart: 175, width: 190, transform: "rotate(-6deg)" }}>
                  <Dots />
                  <div className="pcard-title">{t("nav.schedule")}</div>
                  <div style={{ marginTop: 7, display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 3 }}>
                    {previewGrid.map((tone, i) => (
                      <span key={i} style={{ height: 8, borderRadius: 3, background: tone }} />
                    ))}
                  </div>
                </div>

                <div className="pcard" style={{ top: 66, insetInlineStart: 29, width: 180, transform: "rotate(4deg)" }}>
                  <Dots />
                  <div className="pcard-title">{t("nav.events")}</div>
                  <div style={{ marginTop: 7, height: 6, borderRadius: 99, background: "var(--chip)", width: "80%" }} />
                  <div style={{ marginTop: 5, height: 6, borderRadius: 99, background: "var(--chip)", width: "55%" }} />
                </div>

                <div className="pcard" style={{ top: 128, insetInlineStart: 191, width: 160, transform: "rotate(-2deg)" }}>
                  <Dots />
                  <div className="pcard-title">{t("nav.lostFound")}</div>
                  <div style={{ marginTop: 7, display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", borderRadius: 9, background: "var(--chip)" }}>
                    <Icon name="search" size={10} stroke={2.4} style={{ color: "var(--txt2)" }} />
                    <span style={{ height: 6, borderRadius: 99, background: "var(--txt2)", opacity: .7, flex: 1 }} />
                  </div>
                </div>
  </div>
            </div>
          </div>
        </section>

        {/* ── CTA ───────────────────────────────────────────── */}
        <section className="band">
          <div className="spread">
            <div style={{ flex: "1 1 260px", minWidth: 0 }}>
              <h3 className="h2">{t("ui.ctaTitle")}</h3>
              <p className="body" style={{ marginTop: 6 }}>{t("ui.ctaSub")}</p>
            </div>
            <Link to={user ? "/dashboard" : "/login"} className="btn btn--accent">
              {t("landing.getStarted")}
              <Icon name="arrow" size={14} stroke={2.3} style={arrowFlip} />
            </Link>
          </div>
        </section>

        {/* ── Stat band ─────────────────────────────────────── */}
        <section className="statband">
          {STAT_BAND.map((s) => (
            <div key={s.label} className="statband-card">
              <span className="itile" style={{ width: 40, height: 40, borderRadius: 14, background: rgba(s.tone, .16), color: s.tone, boxShadow: "none" }}>
                <Icon name={s.icon} size={19} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="num" style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-.7px", whiteSpace: "nowrap" }}>{s.value}</div>
                <div style={{ marginTop: 1, fontSize: 10, fontWeight: 600, color: "var(--txt3)", whiteSpace: "nowrap" }}>{s.label}</div>
              </div>
            </div>
          ))}
        </section>

        {/* ── Ecosystem ─────────────────────────────────────── */}
        <section className="row" style={{ alignItems: "baseline", gap: 10 }}>
          <span className="label" style={{ color: "var(--accent)" }}>{t("landing.ecosystem")}</span>
          <h2 style={{ fontSize: "clamp(20px,2.4vw,26px)", fontWeight: 800, letterSpacing: "-1px" }}>
            {t("landing.ecosystemTitle")}
          </h2>
        </section>

        <section className="grid grid-4">
          {ECO_CARDS.map((c) => (
            <Link key={c.to} to={c.to} className={`ecobtn${c.featured ? " ecobtn--featured" : ""}`}>
              <div className="center" style={{ justifyContent: "center", gap: 11, width: "100%" }}>
                <span className="itile" style={{ width: 38, height: 38, borderRadius: 14, background: rgba(c.tone, .16), color: c.tone, boxShadow: "none" }}>
                  <Icon name={c.icon} size={18} />
                </span>
                <span style={{ minWidth: 0, fontSize: 14.5, fontWeight: 800, letterSpacing: "-.3px" }}>{c.title}</span>
                <Icon name="arrow" size={14} stroke={2} style={{ opacity: .6, ...arrowFlip }} />
              </div>
              <span style={{ fontSize: 12, lineHeight: 1.55, opacity: .85 }}>{c.text}</span>
            </Link>
          ))}
        </section>

        {/* ── Footer ────────────────────────────────────────── */}
        <footer className="pubfoot">
          <p>© {d.getFullYear()} Estinvents — ESTIN Béjaïa</p>
          <p style={{ minWidth: 0 }}>{TEAM_FIRST.join(" · ")}</p>
          <div className="row" style={{ gap: 16 }}>
            <Link to="/privacy" className="faint">{t("landing.privacy")}</Link>
            <Link to="/terms" className="faint">{t("landing.terms")}</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
