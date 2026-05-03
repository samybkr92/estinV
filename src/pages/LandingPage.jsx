import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useUi } from "../context/UiContext.jsx";
import AccentPicker from "../components/AccentPicker.jsx";
import {
  Sun, Moon, Cloudy, Globe, ChevronDown,
  CalendarDays, ClipboardCheck, Newspaper, PackageSearch,
} from "lucide-react";

/* ── Professional SVG Logo ─────────────────────────────── */
function EstinLogo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
      <rect width="40" height="40" rx="10" fill="var(--primary)"/>
      <path d="M20 11L8 17l12 6 12-6-12-6z" fill="white" opacity="0.95"/>
      <path d="M14 20.5v5c0 0 2.5 2.5 6 2.5s6-2.5 6-2.5v-5L20 23l-6-2.5z" fill="white" opacity="0.8"/>
      <rect x="30" y="17" width="2" height="6" rx="1" fill="white" opacity="0.7"/>
      <circle cx="31" cy="24" r="1.5" fill="white" opacity="0.7"/>
    </svg>
  );
}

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

  const LANGS = [
    { code:"fr", label:"Français" },
    { code:"en", label:"English"  },
    { code:"ar", flag:"🇩🇿", label:"العربية"  },
  ];

  return (
    <div className="landing-controls">
      <AccentPicker />
      <button className="topbar-icon-btn" onClick={() => setTheme(themeNext)} title={t("themes.color")}>
        <ThemeIcon size={15} />
      </button>
      <div ref={langRef} style={{ position: "relative" }}>
        <button className="topbar-icon-btn topbar-lang-btn" onClick={() => setLangOpen(o => !o)}>
          <Globe size={14} />
          <span className="topbar-lang-label">{lang.toUpperCase()}</span>
          <ChevronDown size={10} />
        </button>
        {langOpen && (
          <div className="topbar-dropdown">
            {LANGS.map(({ code, label }) => (
              <button key={code}
                className={`topbar-dropdown-item${lang === code ? " topbar-dropdown-item--active" : ""}`}
                onClick={() => { setLang(code); setLangOpen(false); }}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { t, lang, isRTL } = useUi();

  const ECO_CARDS = [
    {
      key: "events",
      icon: CalendarDays,
      cls: "eco-card--events",
      iconColor: "#93c5fd",
      tag:   { fr:"Calendrier",  en:"Calendar",  ar:"التقويم"    },
      title: { fr:"Événements",  en:"Events",    ar:"الفعاليات"  },
      text:  {
        fr:"Ne ratez aucun événement. Ateliers, conférences, compétitions sportives — tout centralisé.",
        en:"Never miss a campus event. Workshops, conferences, competitions — all in one place.",
        ar:"لا تفوّت أي فعالية. ورش عمل، مؤتمرات، مسابقات رياضية — كل شيء في مكان واحد.",
      },
    },
    {
      key: "attendance",
      icon: ClipboardCheck,
      cls: "eco-card--attend",
      iconColor: "#86efac",
      tag:   { fr:"Enseignants", en:"Faculty",   ar:"الأساتذة"    },
      title: { fr:"Présence des profs", en:"Professor Attendance", ar:"حضور الأساتذة" },
      text:  {
        fr:"Mises à jour en temps réel sur la présence du corps enseignant et le statut des séances.",
        en:"Real-time updates on faculty presence and lecture status.",
        ar:"تحديثات فورية عن حضور هيئة التدريس وحالة الحصص.",
      },
    },
    {
      key: "news",
      icon: Newspaper,
      cls: "eco-card--news",
      iconColor: "#d8b4fe",
      tag:   { fr:"Actualités",  en:"News",      ar:"الأخبار"     },
      title: { fr:"Actualités du campus", en:"Campus News", ar:"أخبار الحرم" },
      text:  {
        fr:"Annonces universitaires, résultats académiques et nouvelles officielles du campus ESTIN.",
        en:"University announcements, academic results and official ESTIN campus news.",
        ar:"إعلانات الجامعة، النتائج الأكاديمية والأخبار الرسمية لحرم ESTIN.",
      },
    },
    {
      key: "lost",
      icon: PackageSearch,
      cls: "eco-card--lost",
      iconColor: "#fdba74",
      tag:   { fr:"Services",    en:"Services",  ar:"الخدمات"     },
      title: { fr:"Objets perdus", en:"Lost & Found", ar:"المفقودات" },
      text:  {
        fr:"Signalez et retrouvez des objets perdus sur le campus avec photos et contact direct.",
        en:"Report and recover lost items across campus with photos and direct contact.",
        ar:"أبلغ عن الأشياء المفقودة في الحرم واستعدها مع الصور والتواصل المباشر.",
      },
    },
  ];

  const CONTACT_ITEMS = [
    { label: t("about.address"),        detail: "Route nationale n°75,\nAmizour — 06300 Béjaïa, Algérie" },
    { label: t("about.administration"), detail: "+213-34-924-916\ncontact@estin.dz" },
    { label: t("about.academic"),       detail: "scolarite@estin.dz" },
    { label: t("about.clubs"),          detail: "clubs@estin.dz" },
  ];

  return (
    <div className="app-shell landing-shell" dir={isRTL ? "rtl" : "ltr"}>
      {/* ── Navbar ─────────────────────────────────────── */}
      <header className="navbar">
        <div className="navbar-inner page-container">
          <div className="brand">
            <EstinLogo size={32} />
            <span className="brand-text">Estinvents</span>
          </div>
          <nav className="nav-links">
            <Link to="/events"     className="nav-link">{t("nav.events")}</Link>
            <Link to="/attendance" className="nav-link">{t("nav.professors")}</Link>
            <Link to="/news"       className="nav-link">{t("nav.news")}</Link>
            <Link to="/about"      className="nav-link">{t("nav.about")}</Link>
          </nav>
          <div style={{ display:"flex", alignItems:"center", gap:".6rem", flexWrap:"wrap", justifyContent:"center" }}>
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
              <p className="hero-kicker">{t("landing.heroKicker")}</p>
              <h1 className="hero-title">
                {t("landing.heroTitle")}<span>{t("landing.heroTitleSpan")}</span>
              </h1>
              <p className="hero-subtitle">{t("landing.heroSub")}</p>
              <div className="hero-actions">
                <Link to="/login" className="btn-primary">{t("landing.getStarted")}</Link>
                <Link to="/about" className="btn-ghost"
                  style={{ color:"#fff", borderColor:"rgba(255,255,255,.2)", background:"transparent" }}>
                  {t("landing.learnMore")}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Ecosystem ──────────────────────────────────── */}
        <section className="page-container ecosystem-section">
          <div className="ecosystem-header">
            <p className="section-kicker">{t("landing.ecosystem")}</p>
            <h2 className="section-title">{t("landing.ecosystemTitle")}</h2>
            <p className="section-subtitle">{t("landing.ecosystemSub")}</p>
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
                    <p className="eco-card-tag">{card.tag[lang] || card.tag.fr}</p>
                    <h3 className="eco-card-title">{card.title[lang] || card.title.fr}</h3>
                    <p className="eco-card-text">{card.text[lang] || card.text.fr}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Statistics Banner ──────────────────────────── */}
        <section className="stats-banner" style={{ background:"var(--surface-soft)", padding:"4rem 0", borderTop:"1px solid var(--border)", borderBottom:"1px solid var(--border)", margin:"3rem 0" }}>
          <div className="page-container" style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(200px, 1fr))", gap:"2rem", textAlign:"center" }}>
            <div>
              <div style={{ fontSize:"2.5rem", fontWeight:"800", color:"var(--primary)", letterSpacing:"-.04em" }}>+3000</div>
              <div style={{ fontSize:".95rem", color:"var(--text-muted)", fontWeight:"500", textTransform:"uppercase", letterSpacing:".05em", marginTop:".5rem" }}>{t("about.students") || "Students"}</div>
            </div>
            <div>
              <div style={{ fontSize:"2.5rem", fontWeight:"800", color:"var(--primary)", letterSpacing:"-.04em" }}>+150</div>
              <div style={{ fontSize:".95rem", color:"var(--text-muted)", fontWeight:"500", textTransform:"uppercase", letterSpacing:".05em", marginTop:".5rem" }}>{t("nav.professors") || "Professors"}</div>
            </div>
            <div>
              <div style={{ fontSize:"2.5rem", fontWeight:"800", color:"var(--primary)", letterSpacing:"-.04em" }}>24/7</div>
              <div style={{ fontSize:".95rem", color:"var(--text-muted)", fontWeight:"500", textTransform:"uppercase", letterSpacing:".05em", marginTop:".5rem" }}>{t("about.campus") || "Campus Access"}</div>
            </div>
          </div>
        </section>

        {/* ── Contact ────────────────────────────────────── */}
        <section className="contact-section">
          <div className="page-container contact-inner">
            <div className="contact-info">
              <h2 className="contact-title">{t("about.contactInfo")}</h2>
              <ul className="contact-list">
                {CONTACT_ITEMS.map(c => (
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
                  <a href="https://www.google.com/maps?q=ESTIN+Amizour+Bejaia"
                    target="_blank" rel="noreferrer" className="contact-map-link">
                    {lang === "ar" ? "فتح في خرائط Google" : lang === "fr" ? "Ouvrir dans Google Maps" : "Open in Google Maps"}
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
            <button className="footer-link">{t("landing.privacy")}</button>
            <button className="footer-link">{t("landing.terms")}</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
