import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useUi } from "../context/UiContext.jsx";
import AccentPicker from "../components/AccentPicker.jsx";
import {
  Sun, Moon, Cloudy, Globe, ChevronDown,
  CalendarDays, ClipboardCheck, Newspaper, PackageSearch,
} from "lucide-react";

function LandingControls() {
  const { theme, setTheme, lang, setLang, t } = useUi();
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const themeNext = theme === "light" ? "dark" : theme === "dark" ? "grey" : "light";
  const ThemeIcon = theme === "dark" ? Moon : theme === "grey" ? Cloudy : Sun;

  return (
    <div className="landing-controls">
      {/* Accent colour */}
      <AccentPicker />

      {/* Theme */}
      <button className="topbar-icon-btn" onClick={() => setTheme(themeNext)} title="Thème">
        <ThemeIcon size={15} />
      </button>

      {/* Language */}
      <div ref={langRef} style={{ position: "relative" }}>
        <button className="topbar-icon-btn topbar-lang-btn" onClick={() => setLangOpen(o => !o)}>
          <Globe size={14} /><span className="topbar-lang-label">{lang.toUpperCase()}</span><ChevronDown size={10} />
        </button>
        {langOpen && (
          <div className="topbar-dropdown">
            {[["fr","🇫🇷 Français"],["en","🇬🇧 English"]].map(([l, label]) => (
              <button key={l}
                className={`topbar-dropdown-item${lang === l ? " topbar-dropdown-item--active" : ""}`}
                onClick={() => { setLang(l); setLangOpen(false); }}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const ECO_CARDS = [
  {
    key: "events",
    icon: CalendarDays,
    cls: "eco-card--events",
    iconColor: "#93c5fd",
    tagFr: "Calendrier", tagEn: "Calendar",
    titleFr: "Événements", titleEn: "Events",
    textFr: "Ne ratez aucun événement. Ateliers, conférences, compétitions sportives — tout centralisé.",
    textEn: "Never miss a campus event. Workshops, conferences, competitions — all in one place.",
  },
  {
    key: "attendance",
    icon: ClipboardCheck,
    cls: "eco-card--attend",
    iconColor: "#86efac",
    tagFr: "Enseignants", tagEn: "Faculty",
    titleFr: "Présence des profs", titleEn: "Professor Attendance",
    textFr: "Mises à jour en temps réel sur la présence du corps enseignant et le statut des séances.",
    textEn: "Real-time updates on faculty presence and lecture status.",
  },
  {
    key: "news",
    icon: Newspaper,
    cls: "eco-card--news",
    iconColor: "#d8b4fe",
    tagFr: "Actualités", tagEn: "News",
    titleFr: "Actualités du campus", titleEn: "Campus News",
    textFr: "Annonces universitaires, résultats académiques et nouvelles officielles du campus ESTIN.",
    textEn: "University announcements, academic results and official ESTIN campus news.",
  },
  {
    key: "lost",
    icon: PackageSearch,
    cls: "eco-card--lost",
    iconColor: "#fdba74",
    tagFr: "Services", tagEn: "Services",
    titleFr: "Objets perdus", titleEn: "Lost & Found",
    textFr: "Signalez et retrouvez des objets perdus sur le campus avec photos et contact direct.",
    textEn: "Report and recover lost items across campus with photos and direct contact.",
  },
];

export default function LandingPage() {
  const { t, lang } = useUi();
  const isFr = lang === "fr";

  return (
    <div className="app-shell landing-shell">
      {/* ── Navbar ─────────────────────────────────────── */}
      <header className="navbar">
        <div className="navbar-inner page-container">
          <div className="brand">
            <div className="brand-mark">E</div>
            <span className="brand-text">Estinvents</span>
          </div>
          <nav className="nav-links">
            <Link to="/events"     className="nav-link">{t("nav.events")}</Link>
            <Link to="/attendance" className="nav-link">{t("nav.professors")}</Link>
            <Link to="/news"       className="nav-link">{t("nav.news")}</Link>
            <Link to="/about"      className="nav-link">{t("nav.about")}</Link>
          </nav>
          <div style={{ display:"flex", alignItems:"center", gap:".6rem" }}>
            <LandingControls />
            <Link to="/login" className="btn-ghost" style={{ fontSize:".85rem", padding:".48rem 1.2rem" }}>
              {t("nav.login")}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ───────────────────────────────────────── */}
        <section className="hero-wrapper">
          <div className="hero-card page-container">
            <div className="hero-background" />
            <div className="hero-content">
              <p className="hero-kicker">Plateforme Estinvents · ESTIN Béjaïa</p>
              <h1 className="hero-title">
                {isFr ? <>Votre Campus,<span> Centralisé.</span></> : <>Your Campus,<span> Centralized.</span></>}
              </h1>
              <p className="hero-subtitle">
                {isFr
                  ? "Le hub tout-en-un pour la vie universitaire — connectant étudiants et enseignants aux événements, emplois du temps, objets perdus et actualités du campus ESTIN."
                  : "The all-in-one hub for university life — connecting students and faculty to events, schedules, lost & found and campus news."
                }
              </p>
              <div className="hero-actions">
                <Link to="/login" className="btn-primary">
                  {isFr ? "Commencer →" : "Get Started →"}
                </Link>
                <Link to="/about" className="btn-ghost" style={{ color:"#fff", borderColor:"rgba(255,255,255,.2)", background:"transparent" }}>
                  {isFr ? "En savoir plus" : "Learn More"}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Ecosystem ──────────────────────────────────── */}
        <section className="page-container ecosystem-section">
          <div className="ecosystem-header">
            <p className="section-kicker">{isFr ? "Écosystème" : "Ecosystem"}</p>
            <h2 className="section-title">{isFr ? "Tout ce dont vous avez besoin" : "Everything you need"}</h2>
            <p className="section-subtitle">
              {isFr
                ? "Des modules campus conçus pour l'expérience académique moderne de l'étudiant ESTIN."
                : "Campus modules designed for the modern ESTIN student academic experience."
              }
            </p>
          </div>
          <div className="ecosystem-grid">
            {ECO_CARDS.map(card => {
              const Icon = card.icon;
              return (
                <div key={card.key} className={`eco-card ${card.cls}`}>
                  <div className="eco-card-visual">
                    <Icon size={44} color={card.iconColor} strokeWidth={1.5} />
                  </div>
                  <div className="eco-card-body">
                    <p className="eco-card-tag">{isFr ? card.tagFr : card.tagEn}</p>
                    <h3 className="eco-card-title">{isFr ? card.titleFr : card.titleEn}</h3>
                    <p className="eco-card-text">{isFr ? card.textFr : card.textEn}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Contact ────────────────────────────────────── */}
        <section className="contact-section">
          <div className="page-container contact-inner">
            <div className="contact-info">
              <h2 className="contact-title">{isFr ? "Informations de contact" : "Contact Information"}</h2>
              <ul className="contact-list">
                {[
                  { label: isFr ? "Adresse"        : "Address",        detail: "Route nationale n°75,\nAmizour — 06300 Béjaïa, Algérie" },
                  { label: isFr ? "Administration" : "Administration", detail: "+213-34-924-916\ncontact@estin.dz" },
                  { label: isFr ? "Scolarité"      : "Academic Office",detail: "scolarite@estin.dz" },
                  { label: isFr ? "Clubs étudiants": "Student Clubs",  detail: "clubs@estin.dz" },
                ].map(c => (
                  <li key={c.label} className="contact-item">
                    <div className="contact-icon" />
                    <div className="contact-text">
                      <p className="contact-label">{c.label}</p>
                      <p className="contact-detail" style={{ whiteSpace:"pre-line" }}>{c.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="contact-map">
              <div className="contact-map-inner">
                <div className="contact-map-header">
                  <div className="contact-map-dot contact-map-dot--red" />
                  <div className="contact-map-dot contact-map-dot--amber" />
                  <div className="contact-map-dot contact-map-dot--green" />
                </div>
                <div className="contact-map-body">
                  <iframe
                    title="ESTIN Amizour"
                    src="https://www.google.com/maps?q=ESTIN+Amizour+Bejaia+Algeria&output=embed"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="contact-map-frame"
                  />
                  <a href="https://www.google.com/maps?q=ESTIN+Amizour+Bejaia" target="_blank" rel="noreferrer" className="contact-map-link">
                    {isFr ? "Ouvrir dans Google Maps" : "Open in Google Maps"}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="page-container footer-inner">
          <p>© Estinvents — ESTIN Béjaïa</p>
          <div className="footer-links">
            <button className="footer-link">{isFr ? "Confidentialité" : "Privacy"}</button>
            <button className="footer-link">{isFr ? "Conditions" : "Terms"}</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
