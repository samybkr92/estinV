import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { locale } from "../hooks/useNow.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonTable } from "../components/Skeleton.jsx";
import Icon from "../components/Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";

const EMPTY_FORM = {
  professorName: "", professorEmail: "",
  department: "", course: "", room: "",
  startTime: "08:00", endTime: "09:30",
  status: "present", delayMinutes: 0, notes: "",
};

const CYCLE = { present: "delayed", delayed: "cancelled", cancelled: "present" };
const TONE  = { present: "#22C55E", delayed: "#F59E0B", cancelled: "#F04444" };
const TAGCLS = { present: "tag--green", delayed: "tag--amber", cancelled: "tag--red" };

const initialsOf = (n) => (n || "?").split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("").toUpperCase();

export default function AttendancePage() {
  const { user, canManageAttendance, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang } = useUi();

  const [records,    setRecords]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split("T")[0]);
  const [showModal,  setShowModal]  = useState(false);
  const [editRec,    setEditRec]    = useState(null);
  const [saving,     setSaving]     = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);

  const [form, setForm] = useState({
    ...EMPTY_FORM,
    professorName:  canManageAttendance ? (user?.name  || "") : "",
    professorEmail: canManageAttendance ? (user?.email || "") : "",
    department:     user?.department || "",
  });

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/attendance?date=${dateFilter}`)
      .then((r) => r.json())
      .then((data) => setRecords(Array.isArray(data) ? data : []))
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [dateFilter]);

  const openCreate = () => {
    setEditRec(null);
    setForm({ ...EMPTY_FORM, professorName: user?.name || "", professorEmail: user?.email || "", department: user?.department || "" });
    setShowModal(true);
  };
  const openEdit = (rec) => {
    setEditRec(rec);
    setForm({
      professorName: rec.professorName, professorEmail: rec.professorEmail || "",
      department: rec.department || "", course: rec.course || "", room: rec.room || "",
      startTime: rec.startTime || "08:00", endTime: rec.endTime || "09:30",
      status: rec.status, delayMinutes: rec.delayMinutes || 0, notes: rec.notes || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editRec) {
        const res = await fetch(`${API}/api/attendance/${editRec._id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, requesterEmail: user?.email, requesterRole: user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setRecords((p) => p.map((r) => (r._id === editRec._id ? data : r))); toast(t("profile.saved"), "success"); }
        else toast(data.error || "Error", "error");
      } else {
        const res = await fetch(`${API}/api/attendance`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, sessionDate: dateFilter }),
        });
        const data = await res.json();
        if (res.ok) { setRecords((p) => [data, ...p]); toast(t("attendance.addRecord"), "success"); }
        else toast(data.error || "Error", "error");
      }
      setShowModal(false);
    } catch { toast(t("login.serverOffline"), "error"); }
    finally { setSaving(false); }
  };

  /* Tap-to-cycle status pill — a real PUT, not a local-only toggle. */
  const cycleStatus = async (rec) => {
    if (!canManageAttendance) return;
    const next = CYCLE[rec.status] || "present";
    const body = { status: next, delayMinutes: next === "delayed" ? (rec.delayMinutes || 5) : 0, requesterEmail: user?.email, requesterRole: user?.role };
    setRecords((p) => p.map((r) => (r._id === rec._id ? { ...r, ...body } : r)));
    try {
      const res = await fetch(`${API}/api/attendance/${rec._id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
    } catch {
      setRecords((p) => p.map((r) => (r._id === rec._id ? rec : r)));
      toast(t("login.serverOffline"), "error");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/attendance/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email || "")}&requesterRole=${user?.role || ""}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json(); toast(d.error || "Not authorized", "error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setRecords((p) => p.filter((r) => r._id !== confirmDel));
    toast(t("common.delete"), "info");
    setConfirmDel(null); setDeleting(false);
  };

  const counts = useMemo(() => ({
    present:   records.filter((r) => r.status === "present").length,
    delayed:   records.filter((r) => r.status === "delayed").length,
    cancelled: records.filter((r) => r.status === "cancelled").length,
  }), [records]);

  const rate = records.length ? Math.round((counts.present / records.length) * 100) : 0;

  const timeline = useMemo(() => [...records]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
    .slice(0, 6), [records]);

  const STATS = [
    { key: "present",   icon: "check", label: t("attendance.present"),   value: counts.present,   color: TONE.present },
    { key: "delayed",   icon: "clock", label: t("attendance.delayed"),   value: counts.delayed,   color: TONE.delayed },
    { key: "cancelled", icon: "x",     label: t("attendance.cancelled"), value: counts.cancelled, color: TONE.cancelled },
    { key: "rate",      icon: "chart", label: t("ui.rate"),              value: `${rate}%`,       color: "var(--accent)" },
  ];

  return (
    <>
      {/* ── Header ─────────────────────────────────────────── */}
      <section className="glass card">
        <div className="spread">
          <div className="center" style={{ minWidth: 0 }}>
            <span className="itile itile--accent itile--lg"><Icon name="clip" size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">{t("attendance.title")}</h2>
              <p className="meta" style={{ marginTop: 3 }}>{t("ui.attendanceSub")}</p>
            </div>
          </div>
          <div className="row" style={{ gap: 8, flex: "0 0 auto" }}>
            <input type="date" className="input num" style={{ width: "auto" }}
              value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            {canManageAttendance && (
              <button type="button" className="btn btn--accent btn--sm" onClick={openCreate}>
                <Icon name="plus" size={14} /> {t("attendance.addRecord")}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── Stat tiles ─────────────────────────────────────── */}
      <div className="grid grid-4">
        {STATS.map((s) => (
          <div key={s.key} className="stat">
            <span className="itile itile--sm" style={{ background: `${s.color}22`, color: s.color }}>
              <Icon name={s.icon} size={15} />
            </span>
            <span className="stat-val num" style={{ color: s.color }}>{s.value}</span>
            <span className="stat-lbl">{s.label}</span>
          </div>
        ))}
      </div>

      {/* ── Today's summary + activity ─────────────────────── */}
      <div className="grid grid-side">
        <section className="glass card">
          <div className="card-head card-head--tight">
            <div>
              <h3 className="h3">{t("attendance.today")}</h3>
              <p className="meta num" style={{ marginTop: 3 }}>
                {new Date(dateFilter).toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long" })}
              </p>
            </div>
            {canManageAttendance && <span className="micro">{t("ui.tapToCycle")}</span>}
          </div>

          {loading ? <SkeletonTable rows={5} cols={4} /> : records.length === 0 ? (
            <div className="empty"><Icon name="clip" size={26} /><p>{t("attendance.noRecords")}</p></div>
          ) : (
            <ul className="stack-sm">
              {records.map((r) => (
                <li key={r._id} className="lrow">
                  <span className="avi" style={{ background: TONE[r.status] || "var(--accent)" }}>{initialsOf(r.professorName)}</span>
                  <span className="lrow-main">
                    <span className="lrow-title">{r.professorName}</span>
                    <span className="lrow-meta num">
                      {[r.course || r.department, r.room, r.startTime && `${r.startTime}–${r.endTime}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <button type="button" className={`tag ${TAGCLS[r.status] || ""}`}
                    onClick={() => cycleStatus(r)}
                    title={canManageAttendance ? t("ui.tapToCycle") : undefined}
                    style={{ cursor: canManageAttendance ? "pointer" : "default" }}>
                    {r.status === "delayed" && r.delayMinutes
                      ? `${t("attendance.delayed")} +${r.delayMinutes}m`
                      : t(`attendance.${r.status}`)}
                  </button>
                  {isOwnerOf(r.professorEmail) && (
                    <span className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                      <button type="button" className="xbtn" title={t("common.edit")} onClick={() => openEdit(r)}><Icon name="edit" size={13} /></button>
                      <button type="button" className="xbtn" title={t("common.delete")} onClick={() => setConfirmDel(r._id)}><Icon name="trash" size={13} /></button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass card">
          <h3 className="h3" style={{ marginBottom: 14 }}>{t("ui.activity")}</h3>
          {timeline.length === 0 ? (
            <p className="meta">{t("ui.none")}</p>
          ) : (
            <div className="tl">
              {timeline.map((r, i) => (
                <div key={r._id} className="tl-item">
                  <div className="tl-rail">
                    <span className="tl-dot" style={{ background: TONE[r.status] }} />
                    {i < timeline.length - 1 && <span className="tl-line" />}
                  </div>
                  <div className="tl-body">
                    <div className="h4">{r.professorName}</div>
                    <div className="meta" style={{ marginTop: 2 }}>
                      {t(`attendance.${r.status}`)} · {r.course || r.department || "—"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ── Create / edit modal ─────────────────────────────── */}
      {showModal && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <form className="glass modal" onSubmit={handleSubmit}>
            <div className="modal-head">
              <h3 className="h2">{editRec ? t("attendance.editRecord") : t("attendance.addRecord")}</h3>
              <button type="button" className="xbtn" onClick={() => setShowModal(false)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>
            <div className="stack-sm">
              <div className="field">
                <label>{t("attendance.professor")}</label>
                <input className="input" required value={form.professorName}
                  onChange={(e) => setForm({ ...form, professorName: e.target.value })} />
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>{t("attendance.department")}</label>
                  <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t("attendance.course")}</label>
                  <input className="input" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t("attendance.room")}</label>
                  <input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t("attendance.start")}</label>
                  <input className="input num" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t("attendance.status")}</label>
                  <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="present">{t("attendance.present")}</option>
                    <option value="delayed">{t("attendance.delayed")}</option>
                    <option value="cancelled">{t("attendance.cancelled")}</option>
                  </select>
                </div>
                <div className="field">
                  <label>{t("attendance.delay")}</label>
                  <input className="input num" type="number" min="0" value={form.delayMinutes}
                    onChange={(e) => setForm({ ...form, delayMinutes: Number(e.target.value) })} />
                </div>
              </div>
              <div className="field">
                <label>{t("attendance.notes")}</label>
                <textarea className="textarea" placeholder={t("attendance.reason")} value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-foot">
              <button type="submit" className="btn btn--accent" disabled={saving}>
                {saving ? <span className="spinner" /> : t("common.save")}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setShowModal(false)}>{t("common.cancel")}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)} danger loading={deleting}
        title={t("common.delete")} confirmLabel={t("common.delete")}
        onConfirm={handleDelete} onCancel={() => setConfirmDel(null)}
      />
    </>
  );
}
