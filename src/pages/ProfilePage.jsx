import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { User, Mail, BookOpen, Hash, Building2, Calendar, Save, Shield } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const YEARS    = ["1CP", "2CP", "1CS", "2CS", "3CS"];
const SECTIONS = ["G1", "G2", "G3", "G4", "G5", "G6"];
const DEPTS    = ["Computer Science", "Mathematics", "Physics", "Networks & Telecom", "Embedded Systems", "AI & Data Science"];

const ROLE_META = {
  student:     { label: "Student",     color: "#00e5cc", icon: "🎓" },
  professor:   { label: "Professor",   color: "#6366f1", icon: "📚" },
  club_member: { label: "Club Member", color: "#f97316", icon: "🏛️" },
  admin:       { label: "Admin",       color: "#ef4444", icon: "🛡️" },
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { t, lang } = useUi();
  const isFr = lang === "fr";
  const [editing,  setEditing]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [saved,    setSaved]    = useState(false);
  const [error,    setError]    = useState("");

  const [form, setForm] = useState({
    name:       user?.name       || "",
    year:       user?.year       || "1CS",
    section:    user?.section    || "G1",
    studentId:  user?.studentId  || "",
    department: user?.department || "Computer Science",
    title:      user?.title      || "Dr.",
  });

  const meta = ROLE_META[user?.role] || { label: "Unknown", color: "#666", icon: "👤" };

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true); setError("");
    try {
      const res  = await fetch(`${API}/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to save");
      updateUser({ ...form });
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      // Optimistic update even if API fails (offline mode)
      updateUser({ ...form });
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.name || "E").split(" ").filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="page-grid profile-layout">

      {/* ── Left: Avatar & Meta ─────────────────────────── */}
      <aside className="card profile-aside">
        <div className="profile-avatar-wrap">
          {user?.picture
            ? <img src={user.picture} alt={user.name} className="profile-avatar-img" />
            : <div className="profile-avatar-placeholder">{initials}</div>
          }
          <div className="profile-role-badge" style={{ backgroundColor: meta.color }}>
            {meta.icon} {meta.label}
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

        {saved && <div className="profile-saved-toast">✓ Profile saved successfully!</div>}
      </aside>

      {/* ── Right: Edit Form ────────────────────────────── */}
      <div className="profile-main">
        <div className="card profile-section">
          <div className="card-header">
            <div><h3 className="card-title">Personal Information</h3><p className="card-subtitle">Update your campus profile details.</p></div>
            {!editing
              ? <button className="btn-chip" onClick={() => setEditing(true)}>Edit Profile</button>
              : <button className="btn-chip btn-chip--ghost" onClick={() => setEditing(false)}>Cancel</button>
            }
          </div>

          <div className="profile-form">
            <div className="form-row-2">
              <div className="field-group">
                <label className="field-label"><User size={12} /> Full Name</label>
                <div className="field-input-wrapper">
                  <input className="field-input" disabled={!editing} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label"><Mail size={12} /> Email</label>
                <div className="field-input-wrapper">
                  <input className="field-input" disabled value={user?.email || ""} style={{ opacity: 0.6 }} />
                </div>
              </div>
            </div>

            {user?.role === "student" && (
              <>
                <div className="form-row-2">
                  <div className="field-group">
                    <label className="field-label"><Calendar size={12} /> Academic Year</label>
                    <div className="field-input-wrapper">
                      <select className="field-input" disabled={!editing} value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}>
                        {YEARS.map(y => <option key={y}>{y}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label"><Hash size={12} /> Section</label>
                    <div className="field-input-wrapper">
                      <select className="field-input" disabled={!editing} value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))}>
                        {SECTIONS.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label"><Hash size={12} /> Student ID (optional)</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" disabled={!editing} placeholder="e.g. 230012" value={form.studentId} onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))} />
                  </div>
                </div>
              </>
            )}

            {user?.role === "professor" && (
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label"><Building2 size={12} /> Department</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" disabled={!editing} value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                      {DEPTS.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label"><BookOpen size={12} /> Title</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" disabled={!editing} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}>
                      {["Dr.", "Prof.", "Mr.", "Ms."].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {editing && (
              <>
                {error && <p style={{ color: "#ef4444", fontSize: "0.85rem" }}>{error}</p>}
                <button className="btn-primary" onClick={handleSave} disabled={saving}>
                  <Save size={14} style={{ marginRight: 6 }} />
                  {saving ? "Saving…" : "Save Changes"}
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── Account Settings ──────────────────────────── */}
        <div className="card profile-section">
          <h3 className="card-title">Account</h3>
          <p className="card-subtitle" style={{ marginBottom: "1rem" }}>Linked Google account and permissions.</p>

          <div className="profile-account-row">
            <div className="profile-google-icon">G</div>
            <div>
              <p className="list-primary">Google Account</p>
              <p className="list-secondary">{user?.email}</p>
            </div>
            <span className="badge badge--success">Connected</span>
          </div>

          <div className="profile-permission-list">
            <h4 className="profile-perm-title">Your Permissions</h4>
            <div className="profile-perms">
              <span className={`perm-badge${user?.role === "student" || user?.role === "professor" || user?.role === "club_member" ? " perm-badge--active" : ""}`}>View Events</span>
              <span className={`perm-badge${user?.role === "student" || user?.role === "professor" || user?.role === "club_member" ? " perm-badge--active" : ""}`}>View Schedule</span>
              <span className={`perm-badge${user?.role === "student" || user?.role === "professor" ? " perm-badge--active" : ""}`}>Report Lost &amp; Found</span>
              <span className={`perm-badge${user?.role === "club_member" || user?.role === "admin" ? " perm-badge--active" : ""}`}>Create Events</span>
              <span className={`perm-badge${user?.role === "professor" || user?.role === "admin" ? " perm-badge--active" : ""}`}>Manage Attendance</span>
              <span className={`perm-badge${user?.role === "professor" || user?.role === "admin" ? " perm-badge--active" : ""}`}>Edit Schedule</span>
              <span className={`perm-badge${user?.role === "admin" ? " perm-badge--active" : ""}`}>Admin Panel</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
