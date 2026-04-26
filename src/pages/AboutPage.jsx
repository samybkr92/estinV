import { GraduationCap, FlaskConical, BookOpen, Users, Heart } from "lucide-react";
import { useUi } from "../context/UiContext.jsx";

const TEAM = [
  { name:"Boubekeur Samy",            initials:"BS", bg:"#0e7490", color:"#a5f3fc" },
  { name:"Aidi Oussama",              initials:"AO", bg:"#4338ca", color:"#c7d2fe" },
  { name:"Boutria Bilal",             initials:"BB", bg:"#c2410c", color:"#fed7aa" },
  { name:"Ben Arour Islem",           initials:"BI", bg:"#15803d", color:"#bbf7d0" },
  { name:"Khaled Mohamed Redha",      initials:"KR", bg:"#1d4ed8", color:"#bfdbfe" },
  { name:"Merdaci Mohamed Mehdi Safouan", initials:"MM", bg:"#be185d", color:"#fbcfe8" },
];

const STATS = [
  { icon:Users,         value:"+1500", labelFr:"Étudiants",          labelEn:"Students" },
  { icon:BookOpen,      value:"25",    labelFr:"Salles de cours",     labelEn:"Classrooms" },
  { icon:FlaskConical,  value:"10",    labelFr:"Labos de recherche",  labelEn:"Research Labs" },
  { icon:GraduationCap, value:"3",     labelFr:"Spécialités",         labelEn:"Specialities" },
];

// Specialities use FIXED colors — never change with accent picker
const SPECIALITIES = [
  {
    cls: "about-spec-cs",
    code: "CYB",
    nameFr: "Cybersécurité",
    nameEn: "Cybersecurity",
    descFr: "Formation aux techniques de sécurité informatique, cryptographie, gestion des risques et protection des infrastructures numériques contre les menaces modernes.",
    descEn: "Training in IT security techniques, cryptography, risk management and protection of digital infrastructures against modern threats.",
  },
  {
    cls: "about-spec-ai",
    code: "IA",
    nameFr: "Intelligence Artificielle",
    nameEn: "Artificial Intelligence",
    descFr: "Apprentissage automatique, deep learning, traitement du langage naturel et vision par ordinateur pour créer des systèmes intelligents et autonomes.",
    descEn: "Machine learning, deep learning, natural language processing and computer vision to build intelligent autonomous systems.",
  },
  {
    cls: "about-spec-iot",
    code: "IOT",
    nameFr: "Internet des Objets",
    nameEn: "Internet of Things",
    descFr: "Conception de systèmes embarqués, capteurs connectés, protocoles IoT et intégration de l'informatique physique dans le monde réel.",
    descEn: "Design of embedded systems, connected sensors, IoT protocols and integration of physical computing into the real world.",
  },
];

export default function AboutPage() {
  const { lang } = useUi();
  const isFr = lang === "fr";

  return (
    <div className="about-page">

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="about-hero-section">
        <div className="about-hero-badge">{isFr ? "À propos d'ESTIN" : "About ESTIN"}</div>
        <h1 className="about-hero-title">
          {isFr
            ? <>École Supérieure en Technologies<br/>de l'Information et du Numérique</>
            : <>Higher School of Information<br/>and Digital Technologies</>
          }
        </h1>
        <p className="about-hero-sub">
          {isFr
            ? "Située à Amizour, Béjaïa — ESTIN est la grande école algérienne dédiée aux technologies de l'information, formant depuis 2018 la prochaine génération d'ingénieurs innovants."
            : "Located in Amizour, Béjaïa — ESTIN is Algeria's leading engineering school dedicated to information technology, training innovators since 2018."
          }
        </p>
        <a href="https://www.estin.dz" target="_blank" rel="noreferrer"
           className="btn-primary" style={{ alignSelf:"flex-start", textDecoration:"none", display:"inline-flex" }}>
          {isFr ? "Visiter estin.dz ↗" : "Visit estin.dz ↗"}
        </a>
      </div>

      {/* ── Stats ────────────────────────────────────────── */}
      <div className="about-stats-row">
        {STATS.map(s => (
          <div key={s.value} className="about-stat-box card">
            <s.icon size={22} color="var(--primary)" />
            <p className="about-stat-value">{s.value}</p>
            <p className="about-stat-label">{isFr ? s.labelFr : s.labelEn}</p>
          </div>
        ))}
      </div>

      {/* ── Mission / Vision ─────────────────────────────── */}
      <div className="about-mv-grid">
        <div className="card about-mv-card">
          <div className="about-mv-icon" style={{ background:"var(--primary-soft)", color:"var(--primary)" }}>🎯</div>
          <h3 className="card-title">{isFr ? "Notre Mission" : "Our Mission"}</h3>
          <p className="card-subtitle">
            {isFr
              ? "Former des ingénieurs hautement qualifiés en informatique et technologies de l'information, capables d'innover et de contribuer à la transformation numérique de l'Algérie."
              : "Train highly qualified engineers in computer science and information technology, capable of innovating and contributing to Algeria's digital transformation."
            }
          </p>
        </div>
        <div className="card about-mv-card">
          <div className="about-mv-icon" style={{ background:"rgba(99,102,241,.1)", color:"#6366f1" }}>🔭</div>
          <h3 className="card-title">{isFr ? "Notre Vision" : "Our Vision"}</h3>
          <p className="card-subtitle">
            {isFr
              ? "Devenir un centre d'excellence reconnu nationalement et internationalement pour la recherche, le transfert de technologie et la formation d'ingénieurs du numérique."
              : "Become a nationally and internationally recognised excellence centre for research, technology transfer and the training of digital engineers."
            }
          </p>
        </div>
      </div>

      {/* ── 3 Specialities — FIXED COLORS (not accent) ───── */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom:"1.2rem" }}>
          {isFr ? "Nos 3 Spécialités" : "Our 3 Specialities"}
        </h3>
        <div className="about-spec-grid">
          {SPECIALITIES.map((s, i) => (
            <div key={s.code} className={`about-spec-card ${s.cls}`}>
              <div className="about-spec-num">{String(i + 1).padStart(2,"0")}</div>
              <span className="about-spec-code">{s.code}</span>
              <h4 className="about-spec-name">{isFr ? s.nameFr : s.nameEn}</h4>
              <p className="about-spec-desc">{isFr ? s.descFr : s.descEn}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Team ─────────────────────────────────────────── */}
      <div className="about-team-section card">
        <div className="about-team-header">
          <Heart size={18} color="#ef4444" fill="#ef4444" />
          <h3 className="card-title" style={{ margin:0 }}>
            {isFr ? "Fait avec amour par" : "Made with love by"}
          </h3>
          <Heart size={18} color="#ef4444" fill="#ef4444" />
        </div>
        <p className="card-subtitle" style={{ textAlign:"center", marginBottom:"1.8rem" }}>
          {isFr
            ? "Une équipe de six étudiants ESTIN qui ont construit cette plateforme de zéro."
            : "A team of six ESTIN students who built this platform from scratch."
          }
        </p>
        <div className="about-team-grid">
          {TEAM.map(member => (
            <div key={member.name} className="about-team-card">
              <div className="about-team-avatar"
                style={{ background: member.bg, color: member.color }}>
                {member.initials}
              </div>
              <div>
                <p className="about-team-name">{member.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
