import { Link } from "react-router-dom";
import Backdrop from "../components/Backdrop.jsx";
import Icon from "../components/Icon.jsx";
import { ModeSwitch, LangSwitch } from "../components/ThemeControls.jsx";
import { useUi } from "../context/UiContext.jsx";
import { LEGAL, LAST_UPDATED, CONTACT_EMAIL } from "../content/legal.js";

/**
 * The privacy policy and the terms, which share a layout.
 *
 * Public on purpose: Google will not let the OAuth app leave "Testing" while
 * these are behind a login, and a student should be able to read them before
 * deciding to sign in.
 */
export default function LegalPage({ doc }) {
  const { lang, isRTL, t } = useUi();
  const content = LEGAL[doc];

  return (
    <div className="app-root" dir={isRTL ? "rtl" : "ltr"}>
      <Backdrop />

      <div className="legal-wrap">
        <div className="glass legal-card">
          <div className="center" style={{ justifyContent: "flex-end", gap: 8 }}>
            <ModeSwitch compact />
            <LangSwitch compact />
          </div>

          <div className="brand-tile" style={{ marginTop: 4 }}>E</div>
          <h1 className="h2" style={{ marginTop: 14 }}>{content.title[lang]}</h1>
          <p className="meta" style={{ marginTop: 8, lineHeight: 1.6 }}>{content.intro[lang]}</p>

          {content.sections.map((s, i) => (
            <section key={i} style={{ marginTop: 26 }}>
              <h2 className="h3" style={{ fontSize: 15 }}>{s.h[lang]}</h2>
              <p className="meta" style={{ marginTop: 7, lineHeight: 1.75 }}>{s.p[lang]}</p>
            </section>
          ))}

          <section style={{ marginTop: 26 }}>
            <h2 className="h3" style={{ fontSize: 15 }}>
              {lang === "fr" ? "Nous contacter" : lang === "ar" ? "اتصل بنا" : "Contact us"}
            </h2>
            <p className="meta" style={{ marginTop: 7, lineHeight: 1.75 }}>
              <a href={`mailto:${CONTACT_EMAIL}`} className="faint">{CONTACT_EMAIL}</a>
            </p>
          </section>

          <p className="meta2" style={{ marginTop: 26, opacity: 0.7 }}>
            {lang === "fr" ? "Dernière mise à jour : " : lang === "ar" ? "آخر تحديث: " : "Last updated: "}
            {LAST_UPDATED[lang]}
          </p>

          <div className="center" style={{ gap: 10, marginTop: 22, flexWrap: "wrap" }}>
            <Link to={doc === "privacy" ? "/terms" : "/privacy"} className="btn btn--ghost btn--sm">
              {doc === "privacy" ? t("landing.terms") : t("landing.privacy")}
            </Link>
            <Link to="/" className="btn btn--ghost btn--sm">
              <Icon name="arrow" size={13} stroke={2.2} style={{ transform: isRTL ? "none" : "scaleX(-1)" }} />
              {t("login.returnHome")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
