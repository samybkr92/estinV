import { useUi, rgba } from "../context/UiContext.jsx";
import Icon from "../components/Icon.jsx";

/* ── The six students who built Estinvents. Do not remove. ───── */
const TEAM = [
  { name: "Boubekeur Samy",                 initials: "BS", color: "#4C8DFF", lead: true },
  { name: "Aidi Oussama",                   initials: "AO", color: "#9B7BFF" },
  { name: "Boutria Bilal",                  initials: "BB", color: "#FF9451" },
  { name: "Ben Arour Islem",                initials: "BI", color: "#4FBF7B" },
  { name: "Khaled Mohamed Redha",           initials: "KR", color: "#34E0D2" },
  { name: "Merdaci Mohamed Mehdi Safouan",  initials: "MM", color: "#FF7BA8" },
];

const SPECIALITIES = [
  { key: "cs",  code: "CYB", color: "#4C8DFF", icon: "shield" },
  { key: "ai",  code: "IA",  color: "#9B7BFF", icon: "spark"  },
  { key: "iot", code: "IOT", color: "#4FBF7B", icon: "chip"   },
];

const SPEC_NAMES = {
  cs:  { fr: "Cybersécurité",            en: "Cybersecurity",           ar: "الأمن المعلوماتي" },
  ai:  { fr: "Intelligence Artificielle", en: "Artificial Intelligence", ar: "الذكاء الاصطناعي" },
  iot: { fr: "Internet des Objets",      en: "Internet of Things",      ar: "إنترنت الأشياء" },
};

const SPEC_DESCS = {
  cs:  { fr: "Formation aux techniques de sécurité informatique, cryptographie, gestion des risques et protection des infrastructures numériques contre les menaces modernes.",
         en: "Training in IT security techniques, cryptography, risk management and protection of digital infrastructures against modern threats.",
         ar: "تدريب على تقنيات الأمن المعلوماتي، التشفير، إدارة المخاطر وحماية البنية التحتية الرقمية." },
  ai:  { fr: "Apprentissage automatique, deep learning, traitement du langage naturel et vision par ordinateur pour créer des systèmes intelligents et autonomes.",
         en: "Machine learning, deep learning, natural language processing and computer vision to build intelligent autonomous systems.",
         ar: "التعلم الآلي، التعلم العميق، معالجة اللغة الطبيعية والرؤية الحاسوبية لبناء أنظمة ذكية مستقلة." },
  iot: { fr: "Conception de systèmes embarqués, capteurs connectés, protocoles IoT et intégration de l'informatique physique dans le monde réel.",
         en: "Design of embedded systems, connected sensors, IoT protocols and integration of physical computing into the real world.",
         ar: "تصميم الأنظمة المدمجة، الحساسات المتصلة، بروتوكولات إنترنت الأشياء ودمج الحوسبة المادية في العالم الحقيقي." },
};

export default function AboutPage() {
  const { t, lang, isRTL } = useUi();

  const STATS = [
    { icon: "users", value: "+1500", label: t("about.students") },
    { icon: "book",  value: "25",    label: t("about.classrooms") },
    { icon: "chip",  value: "10",    label: t("about.labs") },
    { icon: "cal",   value: "2018",  label: lang === "fr" ? "Fondée en" : lang === "ar" ? "تأسست" : "Founded" },
  ];

  const CONTACT = [
    { icon: "pin",  label: t("about.address"),        detail: "Route nationale n°75,\nAmizour — 06300 Béjaïa, Algérie" },
    { icon: "mail", label: t("about.administration"), detail: "+213-34-924-916\ncontact@estin.dz" },
    { icon: "doc",  label: t("about.academic"),       detail: "scolarite@estin.dz" },
    { icon: "users",label: t("about.clubs"),          detail: "clubs@estin.dz" },
  ];

  return (
    <>
      {/* ── Hero banner ────────────────────────────────────── */}
      <section className="band">
        <span className="tag tag--accent">{t("about.badge")}</span>
        <h1 className="h1" style={{ marginTop: 14, maxWidth: 720 }}>{t("about.heroTitle")}</h1>
        <p className="body" style={{ marginTop: 10, maxWidth: 640 }}>{t("about.heroSub")}</p>
        <a href="https://www.estin.dz" target="_blank" rel="noreferrer" className="btn btn--accent btn--sm" style={{ marginTop: 18 }}>
          {t("about.visitSite")}
        </a>
      </section>

      {/* ── Stats ──────────────────────────────────────────── */}
      <div className="grid grid-4">
        {STATS.map((s) => (
          <div key={s.label} className="stat">
            <span className="itile itile--sm"><Icon name={s.icon} size={15} /></span>
            <span className="stat-val num">{s.value}</span>
            <span className="stat-lbl">{s.label}</span>
          </div>
        ))}
      </div>

      {/* ── Mission / Vision ───────────────────────────────── */}
      <div className="grid grid-2">
        <section className="glass card">
          <span className="itile itile--accent"><Icon name="flag" size={17} /></span>
          <h3 className="h3" style={{ marginTop: 12 }}>{t("about.mission")}</h3>
          <p className="body" style={{ marginTop: 7 }}>{t("about.missionText")}</p>
        </section>
        <section className="glass card">
          <span className="itile itile--accent"><Icon name="spark" size={17} /></span>
          <h3 className="h3" style={{ marginTop: 12 }}>{t("about.vision")}</h3>
          <p className="body" style={{ marginTop: 7 }}>{t("about.visionText")}</p>
        </section>
      </div>

      {/* ── Founders ───────────────────────────────────────── */}
      <section className="band">
        <div className="center" style={{ gap: 10 }}>
          <span className="itile itile--accent"><Icon name="spark" size={17} /></span>
          <div>
            <h3 className="h2">{t("about.madeWith")}</h3>
            <p className="meta" style={{ marginTop: 3 }}>{t("about.teamSub")}</p>
          </div>
        </div>
        <div className="team-grid">
          {TEAM.map((m) => (
            <div key={m.name} className={`club-tile team-tile${m.lead ? " team-tile--lead" : ""}`}>
              <span className="avi" style={{ background: m.color, width: 30, height: 30, borderRadius: 12, fontSize: 10.5 }}>{m.initials}</span>
              <span className="n" style={{ fontSize: 12 }}>{m.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Specialities ───────────────────────────────────── */}
      <div className="grid grid-3">
        {SPECIALITIES.map((s) => (
          <section key={s.key} className="glass card">
            <div className="center" style={{ gap: 10 }}>
              <span className="itile" style={{ background: rgba(s.color, 0.18), color: s.color }}>
                <Icon name={s.icon} size={17} />
              </span>
              <span className="tag" style={{ background: rgba(s.color, 0.16), borderColor: "transparent", color: s.color }}>{s.code}</span>
            </div>
            <h3 className="h3" style={{ marginTop: 12 }}>{SPEC_NAMES[s.key][lang] || SPEC_NAMES[s.key].fr}</h3>
            <p className="body" style={{ marginTop: 7, fontSize: 11.5 }}>{SPEC_DESCS[s.key][lang] || SPEC_DESCS[s.key].fr}</p>
          </section>
        ))}
      </div>

      {/* ── Contact ────────────────────────────────────────── */}
      <div className="grid grid-side">
        <section className="glass card">
          <h3 className="h3" style={{ marginBottom: 14 }}>{t("about.contactInfo")}</h3>
          <div className="grid grid-2" style={{ gap: 10 }}>
            {CONTACT.map((c) => (
              <div key={c.label} className="lrow" style={{ alignItems: "flex-start" }}>
                <span className="itile itile--sm"><Icon name={c.icon} size={14} /></span>
                <span className="lrow-main">
                  <span className="lrow-meta">{c.label}</span>
                  <span className="meta2" style={{ whiteSpace: "pre-line", display: "block", marginTop: 2 }}>{c.detail}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="glass" style={{ overflow: "hidden" }}>
          <div className="center" style={{ gap: 5, padding: "12px 16px", borderBottom: "1px solid var(--brd)" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#F04444" }} />
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#F59E0B" }} />
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22C55E" }} />
            <span className="micro" style={{ marginInlineStart: 8 }}>ESTIN Amizour</span>
          </div>
          <iframe
            title="ESTIN Amizour"
            src="https://www.google.com/maps?q=ESTIN+Amizour+Bejaia+Algeria&output=embed"
            loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            style={{ width: "100%", height: 262, border: 0, display: "block" }}
          />
          <a href="https://www.google.com/maps?q=ESTIN+Amizour+Bejaia" target="_blank" rel="noreferrer"
            className="meta" style={{ display: "block", padding: "11px 16px", textAlign: "center", borderTop: "1px solid var(--brd)" }}>
            {lang === "ar" ? "فتح في خرائط Google" : lang === "fr" ? "Ouvrir dans Google Maps" : "Open in Google Maps"}
          </a>
        </section>
      </div>
    </>
  );
}
