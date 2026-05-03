import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { User, Mail, BookOpen, Hash, Building2, Calendar, Save, Shield } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const YEARS    = ["1CP", "2CP", "1CS", "2CS", "3CS"];
const SECTIONS = ["G1", "G2", "G3", "G4", "G5", "G6"];
const DEPTS    = ["Computer Science", "Mathematics", "Physics", "Networks & Telecom", "Embedded Systems", "AI & Data Science"];

const ROLE_META = {
  student:     { color: "#00e5cc", icon: "🎓" },
  professor:   { color: "#6366f1", icon: "📚" },
  club_member: { color: "#f97316", icon: "🏛️" },
  admin:       { color: "#ef4444", icon: "🛡️" },
  administration: { color: "#ef4444", icon: "🏛️" },
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { t } = useUi();
  const [editing,  setEditing]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [saved,    setSaved]    = useState(false);

  const [form, setForm] = useState({
    name:       user?.name       || "",
    year:       user?.year       || "1CS",
    section:    user?.section    || "G1",
    studentId:  user?.studentId  || "",
    department: user?.department || "Computer Science",
    title:      user?.title      || "Dr.",
  });

  const meta = ROLE_META[user?.role] || { color: "#666", icon: "👤" };

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed");
      updateUser({ ...form });
    } catch {
      updateUser({ ...form });
    } finally {
      setSaving(false);
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const initials = (user?.name || "E").split(" ").filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="page-grid profile-layout">

      {/* ── Left: Avatar & Meta ─────────────────────────── */}
      <aside className="card profile-aside">
        <div className="profile-avatar-wrap">
          {user?.picture
            ? <img src={user.picture} alt={user.name} className="profile-avatar-img" referrerpolicy="no-referrer" />
            : <div className="profile-avatar-placeholder">{initials}</div>
          }
          <div className="profile-role-badge" style={{ backgroundColor: meta.color }}>
            {meta.icon} {t(`roles.${user?.role||"student"}`)}
          </div>
        </div>

        <h2 className="profile-name">{user?.name || "—"}</h2>
        <p className="profile-email">{user?.email}</p>

        <div className="profile-info-list">
          {user?.role === "student" && <>
            <div className="profile-info-item"><Calendar size={14} /><span>{user.year || "—"} · {user.section || "—"}</span></div>
            {user?.studentId && <div className="profile-info-item"><Hash size={14} /><span>ID: {user.studentId}</span></div>}
          </>}
          {user?.role === "professor" && <>
            <div className="profile-info-item"><Building2 size={14} /><span>{user.department || "—"}</span></div>
            <div className="profile-info-item"><BookOpen size={14} /><span>{user.title || "Dr."}</span></div>
          </>}
          {user?.role === "club_member" && <>
            <div className="profile-info-item"><Shield size={14} /><span>{user.clubName || "Club Member"}</span></div>
          </>}
          <div className="profile-info-item"><Mail size={14} /><span>{user?.email}</span></div>
        </div>

        {saved && <div className="profile-saved-toast">✓ {t("profile.saved")}</div>}
      </aside>

      {/* ── Right: Edit Form ────────────────────────────── */}
      <div className="profile-main">
        <div className="card profile-section">
          <div className="card-header">
            <div>
              <h3 className="card-title">{t("profile.personalInfo")}</h3>
              <p className="card-subtitle">{t("profile.updateDetails")}</p>
            </div>
            {!editing
              ? <button className="btn-chip" onClick={() => setEditing(true)}>{t("profile.editProfile")}</button>
              : <button className="btn-chip btn-chip--ghost" onClick={() => setEditing(false)}>{t("common.cancel")}</button>
            }
          </div>

          <div className="profile-form">
            <div className="form-row-2">
              <div className="field-group">
                <label className="field-label"><User size={12} /> {t("profile.fullName")}</label>
                <div className="field-input-wrapper">
                  <input className="field-input" disabled={!editing} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label"><Mail size={12} /> {t("profile.email")}</label>
                <div className="field-input-wrapper">
                  <input className="field-input" disabled value={user?.email || ""} style={{ opacity: 0.6 }} />
                </div>
              </div>
            </div>

            {user?.role === "student" && (
              <>
                <div className="form-row-2">
                  <div className="field-group">
                    <label className="field-label"><Calendar size={12} /> {t("profile.academicYear")}</label>
                    <div className="field-input-wrapper">
                      <select className="field-input" disabled={!editing} value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}>
                        {YEARS.map(y => <option key={y}>{y}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label"><Hash size={12} /> {t("profile.section")}</label>
                    <div className="field-input-wrapper">
                      <select className="field-input" disabled={!editing} value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))}>
                        {SECTIONS.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label"><Hash size={12} /> {t("profile.studentIdOptional")}</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" disabled={!editing} placeholder="e.g. 230012" value={form.studentId} onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))} />
                  </div>
                </div>
              </>
            )}

            {user?.role === "professor" && (
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label"><Building2 size={12} /> {t("profile.department")}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" disabled={!editing} value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                      {DEPTS.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label"><BookOpen size={12} /> {t("profile.titleLabel")}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" disabled={!editing} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}>
                      {["Dr.", "Prof.", "Mr.", "Ms."].map(ti => <option key={ti}>{ti}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {editing && (
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                <Save size={14} style={{ marginRight: 6 }} />
                {saving ? t("profile.saving") : t("profile.save")}
              </button>
            )}
          </div>
        </div>

        {/* ── Account Settings ──────────────────────────── */}
        <div className="card profile-section">
          <h3 className="card-title">{t("profile.account")}</h3>
          <p className="card-subtitle" style={{ marginBottom: "1rem" }}>{t("profile.linkedAccount")}</p>

          <div className="profile-account-row">
            <div className="profile-google-icon">G</div>
            <div>
              <p className="list-primary">{t("profile.googleAccount")}</p>
              <p className="list-secondary">{user?.email}</p>
            </div>
            <span className="badge badge--success">{t("profile.connected")}</span>
          </div>

          <div className="profile-permission-list">
            <h4 className="profile-perm-title">{t("profile.permissions")}</h4>
            <div className="profile-perms">
              <span className={`perm-badge${["student","professor","club_member","administration","admin"].includes(user?.role) ? " perm-badge--active" : ""}`}>{t("profile.viewEvents")}</span>
              <span className={`perm-badge${["student","professor","club_member","administration","admin"].includes(user?.role) ? " perm-badge--active" : ""}`}>{t("profile.viewSchedule")}</span>
              <span className={`perm-badge${["student","professor"].includes(user?.role) ? " perm-badge--active" : ""}`}>{t("profile.reportLostFound")}</span>
              <span className={`perm-badge${["club_member","professor","administration","admin"].includes(user?.role) ? " perm-badge--active" : ""}`}>{t("profile.createEvents")}</span>
              <span className={`perm-badge${["professor","administration","admin"].includes(user?.role) ? " perm-badge--active" : ""}`}>{t("profile.manageAttendance")}</span>
              <span className={`perm-badge${["professor","administration","admin"].includes(user?.role) ? " perm-badge--active" : ""}`}>{t("profile.editSchedule")}</span>
              <span className={`perm-badge${user?.role === "admin" ? " perm-badge--active" : ""}`}>{t("profile.adminPanel")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
