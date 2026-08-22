import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi, THEMES } from "../context/UiContext.jsx";
import { locale } from "../hooks/useNow.js";
import Icon from "../components/Icon.jsx";
import { LangSwitch, AccentRow } from "../components/ThemeControls.jsx";

const API = import.meta.env.VITE_API_URL || "";
const YEARS    = ["1CP", "2CP", "1CS", "2CS", "3CS"];
const SECTIONS = ["G1", "G2", "G3", "G4", "G5", "G6"];
const DEPTS    = ["Computer Science", "Mathematics", "Physics", "Networks & Telecom", "Embedded Systems", "AI & Data Science"];
const MODES    = ["light", "dark", "grey"];

const ROLE_TONE = {
  student: "#34E0D2", professor: "#9B7BFF", club_member: "#FF9451",
  admin: "#F2635C", administration: "#F2635C",
};

export default function ProfilePage() {
  const { user, updateUser, isStudent, isProfessor, isClubMember, isAdministration, isAdmin,
          canCreateEvent, canManageSchedule, canManageAttendance, canPostNews, canReportLostFound } = useAuth();
  const { t, lang, theme, setTheme } = useUi();

  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);

  const [form, setForm] = useState({
    name:       user?.name       || "",
    year:       user?.year       || "1CS",
    section:    user?.section    || "G1",
    studentId:  user?.studentId  || "",
    department: user?.department || "Computer Science",
    title:      user?.title      || "Dr.",
  });

  const tone = ROLE_TONE[user?.role] || "var(--accent)";
  const initials = (user?.name || "E").split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/users/${user.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed");
      updateUser({ ...form });
    } catch {
      updateUser({ ...form });
    } finally {
      setSaving(false); setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const INFO = [
    isStudent && { icon: "cal",   label: t("profile.academicYear"), value: user?.year },
    isStudent && { icon: "users", label: t("profile.section"),      value: user?.section },
    isStudent && user?.studentId && { icon: "doc", label: t("profile.studentId"), value: user.studentId },
    (isProfessor || isAdministration) && { icon: "book", label: t("profile.department"), value: user?.department },
    (isProfessor || isAdministration) && { icon: "user", label: t("profile.titleLabel"), value: user?.title },
    isClubMember && { icon: "shield", label: "Club", value: user?.clubName },
    { icon: "mail", label: t("profile.email"), value: user?.email },
    user?.createdAt && { icon: "clock", label: t("common.today"), value: new Date(user.createdAt).toLocaleDateString(locale(lang)) },
  ].filter(Boolean);

  const PERMS = [
    { label: t("profile.viewEvents"),      ok: true },
    { label: t("profile.viewSchedule"),    ok: true },
    { label: t("profile.reportLostFound"), ok: canReportLostFound },
    { label: t("profile.createEvents"),    ok: canCreateEvent },
    { label: t("profile.manageAttendance"),ok: canManageAttendance },
    { label: t("profile.editSchedule"),    ok: canManageSchedule },
    { label: t("news.postArticle"),        ok: canPostNews },
    { label: t("profile.adminPanel"),      ok: isAdmin },
  ];

  return (
    <div className="grid grid-side-l">
      {/* ── Left column ──────────────────────────────────── */}
      <div className="stack stack--fill">
        <section className="glass card" style={{ textAlign: "center" }}>
          <div style={{ width: 84, height: 84, margin: "0 auto 14px", borderRadius: 30, overflow: "hidden",
            background: "var(--accent)", color: "var(--onac)", display: "grid", placeItems: "center",
            fontSize: 28, fontWeight: 800, boxShadow: "0 10px 24px var(--acsoft), inset 0 1px 0 rgba(255,255,255,.4)" }}>
            {user?.picture
              ? <img src={user.picture} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : initials}
          </div>
          <h2 className="h2">{user?.name || "—"}</h2>
          <p className="meta" style={{ marginTop: 4 }}>{user?.email}</p>
          <span className="tag" style={{ marginTop: 12, background: `${tone}22`, borderColor: "transparent", color: tone }}>
            {t(`roles.${user?.role || "student"}`)}
          </span>

          <div className="stack-sm" style={{ marginTop: 18, textAlign: "start" }}>
            {INFO.map((i) => (
              <div key={i.label} className="lrow" style={{ padding: "10px 12px" }}>
                <span className="itile itile--sm"><Icon name={i.icon} size={14} /></span>
                <span className="lrow-main">
                  <span className="lrow-meta">{i.label}</span>
                  <span className="lrow-title">{i.value || "—"}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="glass card">
          <h3 className="h3" style={{ marginBottom: 14 }}>{t("profile.permissions")}</h3>
          <div className="stack-sm">
            {PERMS.map((p) => (
              <div key={p.label} className="center" style={{ gap: 10 }}>
                <span className="itile itile--sm" style={{
                  width: 24, height: 24, borderRadius: 10,
                  background: p.ok ? "rgba(34,197,94,.16)" : "rgba(240,68,68,.13)",
                  color: p.ok ? "#22C55E" : "#F04444",
                }}>
                  <Icon name={p.ok ? "check" : "x"} size={12} stroke={2.6} />
                </span>
                <span className="meta2" style={{ color: p.ok ? "var(--txt)" : "var(--txt3)" }}>{p.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ── Right column ─────────────────────────────────── */}
      <div className="stack stack--fill">
        {/* Appearance */}
        <section className="glass card">
          <div className="card-head card-head--tight">
            <div>
              <h3 className="h3">{t("ui.appearance")}</h3>
              <p className="meta" style={{ marginTop: 3 }}>{t("ui.appearanceNote")}</p>
            </div>
            <LangSwitch />
          </div>

          <div className="grid grid-3" style={{ gap: 10 }}>
            {MODES.map((m) => (
              <button key={m} type="button" onClick={() => setTheme(m)}
                style={{
                  cursor: "pointer", padding: 0, overflow: "hidden", borderRadius: 20,
                  border: `2px solid ${theme === m ? "var(--accent)" : "var(--brd)"}`,
                  background: THEMES[m].wall, textAlign: "start",
                }}>
                <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ height: 22, borderRadius: 9, background: THEMES[m].surf, border: `1px solid ${THEMES[m].brd}` }} />
                  <span style={{ height: 12, width: "70%", borderRadius: 6, background: THEMES[m].surf2 }} />
                  <span style={{ marginTop: 2, fontSize: 10.5, fontWeight: 800, color: THEMES[m].txt }}>{t(`themes.${m}`)}</span>
                </div>
              </button>
            ))}
          </div>

          <div style={{ marginTop: 16 }}>
            <p className="label" style={{ marginBottom: 8 }}>{t("ui.color")}</p>
            <AccentRow />
          </div>
        </section>

        {/* Personal information */}
        <section className="glass card">
          <div className="card-head card-head--tight">
            <div>
              <h3 className="h3">{t("profile.personalInfo")}</h3>
              <p className="meta" style={{ marginTop: 3 }}>{t("profile.updateDetails")}</p>
            </div>
            {saved && <span className="tag tag--green"><Icon name="check" size={11} stroke={3} />{t("profile.saved")}</span>}
          </div>

          <form onSubmit={handleSave} className="stack-sm">
            <div className="field">
              <label>{t("profile.fullName")}</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>

            {isStudent && (
              <div className="grid grid-3" style={{ gap: 12 }}>
                <div className="field">
                  <label>{t("profile.academicYear")}</label>
                  <select className="select" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                    {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>{t("profile.section")}</label>
                  <select className="select" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                    {SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>{t("profile.studentId")}</label>
                  <input className="input num" value={form.studentId} placeholder={t("roleSelect.matricule")}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })} />
                </div>
              </div>
            )}

            {(isProfessor || isAdministration) && (
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>{t("profile.department")}</label>
                  <select className="select" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                    {DEPTS.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>{t("profile.titleLabel")}</label>
                  <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
              </div>
            )}

            <div className="field">
              <label>{t("profile.email")}</label>
              <input className="input" value={user?.email || ""} disabled style={{ opacity: .65 }} />
            </div>

            <div style={{ marginTop: 6 }}>
              <button type="submit" className="btn btn--accent" disabled={saving}>
                {saving ? <span className="spinner" /> : <Icon name="check" size={14} stroke={2.4} />}
                {saving ? t("profile.saving") : t("profile.save")}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
