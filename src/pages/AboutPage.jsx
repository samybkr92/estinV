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

const SPECIALITIES = [
  { cls:"about-spec-cs",  code:"CYB", key:"cs"  },
  { cls:"about-spec-ai",  code:"IA",  key:"ai"  },
  { cls:"about-spec-iot", code:"IOT", key:"iot" },
];

const SPEC_NAMES = {
  cs:  { fr:"Cybersécurité",           en:"Cybersecurity",          ar:"الأمن المعلوماتي" },
  ai:  { fr:"Intelligence Artificielle", en:"Artificial Intelligence", ar:"الذكاء الاصطناعي" },
  iot: { fr:"Internet des Objets",     en:"Internet of Things",     ar:"إنترنت الأشياء" },
};

const SPEC_DESCS = {
  cs:  { fr:"Formation aux techniques de sécurité informatique, cryptographie, gestion des risques et protection des infrastructures numériques contre les menaces modernes.", en:"Training in IT security techniques, cryptography, risk management and protection of digital infrastructures against modern threats.", ar:"تدريب على تقنيات الأمن المعلوماتي، التشفير، إدارة المخاطر وحماية البنية التحتية الرقمية." },
  ai:  { fr:"Apprentissage automatique, deep learning, traitement du langage naturel et vision par ordinateur pour créer des systèmes intelligents et autonomes.", en:"Machine learning, deep learning, natural language processing and computer vision to build intelligent autonomous systems.", ar:"التعلم الآلي، التعلم العميق، معالجة اللغة الطبيعية والرؤية الحاسوبية لبناء أنظمة ذكية مستقلة." },
  iot: { fr:"Conception de systèmes embarqués, capteurs connectés, protocoles IoT et intégration de l'informatique physique dans le monde réel.", en:"Design of embedded systems, connected sensors, IoT protocols and integration of physical computing into the real world.", ar:"تصميم الأنظمة المدمجة، الحساسات المتصلة، بروتوكولات إنترنت الأشياء ودمج الحوسبة المادية في العالم الحقيقي." },
};

export default function AboutPage() {
  const { t, lang } = useUi();

  const STATS = [
    { icon:Users,         value:"+1500", label: t("about.students") },
    { icon:BookOpen,      value:"25",    label: t("about.classrooms") },
    { icon:FlaskConical,  value:"10",    label: t("about.labs") },
    { icon:GraduationCap, value:"3",     label: t("about.specs") },
  ];

  const CONTACT_ITEMS = [
    { label: t("about.address"),        detail:"Route nationale n°75,\nAmizour — 06300 Béjaïa, Algérie" },
    { label: t("about.administration"), detail:"+213-34-924-916\ncontact@estin.dz" },
    { label: t("about.academic"),       detail:"scolarite@estin.dz" },
    { label: t("about.clubs"),          detail:"clubs@estin.dz" },
  ];

  return (
    <div className="about-page">

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="about-hero-section">
        <div className="about-hero-badge">{t("about.badge")}</div>
        <h1 className="about-hero-title">{t("about.heroTitle")}</h1>
        <p className="about-hero-sub">{t("about.heroSub")}</p>
        <a href="https://www.estin.dz" target="_blank" rel="noreferrer"
           className="btn-primary" style={{ alignSelf:"flex-start", textDecoration:"none", display:"inline-flex" }}>
          {t("about.visitSite")}
        </a>
      </div>

      {/* ── Stats ────────────────────────────────────────── */}
      <div className="about-stats-row">
        {STATS.map(s => (
          <div key={s.value} className="about-stat-box card">
            <s.icon size={22} color="var(--primary)" />
            <p className="about-stat-value">{s.value}</p>
            <p className="about-stat-label">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Mission / Vision ─────────────────────────────── */}
      <div className="about-mv-grid">
        <div className="card about-mv-card">
          <div className="about-mv-icon" style={{ background:"var(--primary-soft)", color:"var(--primary)" }}>🎯</div>
          <h3 className="card-title">{t("about.mission")}</h3>
          <p className="card-subtitle">{t("about.missionText")}</p>
        </div>
        <div className="card about-mv-card">
          <div className="about-mv-icon" style={{ background:"rgba(99,102,241,.1)", color:"#6366f1" }}>🔭</div>
          <h3 className="card-title">{t("about.vision")}</h3>
          <p className="card-subtitle">{t("about.visionText")}</p>
        </div>
      </div>

      {/* ── 3 Specialities ───── */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom:"1.2rem" }}>{t("about.specialities")}</h3>
        <div className="about-spec-grid">
          {SPECIALITIES.map((s, i) => (
            <div key={s.code} className={`about-spec-card ${s.cls}`}>
              <div className="about-spec-num">{String(i + 1).padStart(2,"0")}</div>
              <span className="about-spec-code">{s.code}</span>
              <h4 className="about-spec-name">{SPEC_NAMES[s.key][lang] || SPEC_NAMES[s.key].fr}</h4>
              <p className="about-spec-desc">{SPEC_DESCS[s.key][lang] || SPEC_DESCS[s.key].fr}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Contact ─────────────────────────────────────── */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom:"1.2rem" }}>{t("about.contactInfo")}</h3>
        <div className="about-contact-grid">
          {CONTACT_ITEMS.map(c => (
            <div key={c.label} className="contact-item">
              <div className="contact-icon"/>
              <div className="contact-text">
                <p className="contact-label">{c.label}</p>
                <p className="contact-detail" style={{ whiteSpace:"pre-line" }}>{c.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Team ─────────────────────────────────────────── */}
      <div className="about-team-section card">
        <div className="about-team-header">
          <Heart size={18} color="#ef4444" fill="#ef4444" />
          <h3 className="card-title" style={{ margin:0 }}>{t("about.madeWith")}</h3>
          <Heart size={18} color="#ef4444" fill="#ef4444" />
        </div>
        <p className="card-subtitle" style={{ textAlign:"center", marginBottom:"1.8rem" }}>
          {t("about.teamSub")}
        </p>
        <div className="about-team-grid">
          {TEAM.map(member => (
            <div key={member.name} className="about-team-card">
              <div className="about-team-avatar" style={{ background: member.bg, color: member.color }}>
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
