import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi, TONE, rgba } from "../context/UiContext.jsx";
import { useNow, pad, toMin } from "../hooks/useNow.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";
import Icon from "../components/Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";
const YEARS = ["1CP", "2CP", "1CS", "2CS", "3CS"];
const SEMS  = ["S1", "S2"];
const TYPES = ["lecture", "td", "tp"];

/* the design's four session tones, keyed to this backend's type values */
const toneOf = (type, cancelled) =>
  cancelled ? TONE.cancelled
  : (type || "").toLowerCase() === "tp" ? TONE.tp
  : (type || "").toLowerCase() === "td" ? TONE.td
  : TONE.cours;

const YEAR_GROUPS = {
  "1CP": Array.from({ length: 12 }, (_, i) => `G${i + 1}`),
  "2CP": Array.from({ length: 10 }, (_, i) => `G${i + 1}`),
  "1CS": Array.from({ length: 8 },  (_, i) => `G${i + 1}`),
  "2CS": Array.from({ length: 6 },  (_, i) => `G${i + 1}`),
  "3CS": Array.from({ length: 6 },  (_, i) => `G${i + 1}`),
};

const DAY_START = 8;   // grid starts at 08:00
const DAY_END   = 18;  // …and ends at 18:00
const HOUR_PX   = 66;

export default function SchedulePage() {
  const { user, canManageSchedule } = useAuth();
  const toast = useToast();
  const { t, isRTL } = useUi();
  const now = useNow(30000);

  const DAYS_RAW = t("schedule.days");
  const DAYS = Array.isArray(DAYS_RAW) ? DAYS_RAW : [];
  const DAY_SHORT = t("ui.dayShort");

  const [slots,      setSlots]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [yearFilter, setYearFilter] = useState(user?.year || "1CS");
  const [secFilter,  setSecFilter]  = useState(user?.section || "G1");
  const [semFilter,  setSemFilter]  = useState("S1");
  const [view,       setView]       = useState("week");
  const [showModal,  setShowModal]  = useState(false);
  const [editSlot,   setEditSlot]   = useState(null);
  const [showCancel, setShowCancel] = useState(null);
  const [cancelNote, setCancelNote] = useState("");
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);

  const groups = YEAR_GROUPS[yearFilter] || YEAR_GROUPS["1CS"];

  const emptyForm = {
    course: "", code: "",
    professor: canManageSchedule ? (user?.name || "") : "",
    professorEmail: canManageSchedule ? (user?.email || "") : "",
    room: "", section: secFilter, year: yearFilter,
    dayOfWeek: 0, startTime: "08:00", endTime: "09:30",
    type: "lecture", semester: semFilter, speciality: null,
    ownerEmail: user?.email || "",
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setLoading(true);
    const p = new URLSearchParams({ year: yearFilter, section: secFilter, semester: semFilter });
    fetch(`${API}/api/schedule?${p}`)
      .then((r) => r.json())
      .then((data) => setSlots(Array.isArray(data) ? data : []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [yearFilter, secFilter, semFilter]);

  const openCreate = () => { setEditSlot(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (slot) => {
    setEditSlot(slot);
    setForm({
      course: slot.course, code: slot.code || "", professor: slot.professor || "",
      professorEmail: slot.professorEmail || "", room: slot.room || "",
      section: slot.section, year: slot.year, dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime, endTime: slot.endTime,
      type: slot.type, semester: slot.semester, speciality: slot.speciality || null,
      ownerEmail: slot.ownerEmail || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editSlot) {
        const res = await fetch(`${API}/api/schedule/${editSlot._id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, requesterEmail: user?.email, requesterRole: user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setSlots((p) => p.map((s) => (s._id === editSlot._id ? data : s))); toast(t("profile.saved"), "success"); }
        else toast(data.error || "Error", "error");
      } else {
        const res = await fetch(`${API}/api/schedule`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, type: form.type.toLowerCase(), ownerEmail: user?.email }),
        });
        const data = await res.json();
        if (res.ok) { setSlots((p) => [...p, data]); toast(t("schedule.addSession"), "success"); }
        else toast(data.error || "Error", "error");
      }
      setShowModal(false);
    } catch { toast(t("login.serverOffline"), "error"); }
  };

  const handleCancel = async (id) => {
    try {
      await fetch(`${API}/api/schedule/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelled: true, cancelNote, requesterEmail: user?.email, requesterRole: user?.role }),
      });
    } catch {}
    setSlots((p) => p.map((s) => (s._id === id ? { ...s, cancelled: true, cancelNote } : s)));
    toast(t("schedule.cancelled"), "warning");
    setShowCancel(null); setCancelNote("");
  };

  const handleRestore = async (id) => {
    try {
      await fetch(`${API}/api/schedule/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelled: false, cancelNote: "", requesterEmail: user?.email, requesterRole: user?.role }),
      });
    } catch {}
    setSlots((p) => p.map((s) => (s._id === id ? { ...s, cancelled: false, cancelNote: "" } : s)));
    toast(t("schedule.restoreSession"), "success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetch(`${API}/api/schedule/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email || "")}&requesterRole=${user?.role || ""}`, { method: "DELETE" });
    } catch {}
    setSlots((p) => p.filter((s) => s._id !== confirmDel));
    toast(t("common.delete"), "info");
    setConfirmDel(null); setDeleting(false);
  };

  /* ── derived view data ─────────────────────────────────── */
  const byDay = useMemo(() => DAYS.map((day, idx) => ({
    day, idx,
    slots: slots.filter((s) => s.dayOfWeek === idx).sort((a, b) => (a.startTime || "").localeCompare(b.startTime || "")),
  })), [slots, DAYS]);

  const d = new Date(now);
  const todayIdx = d.getDay();
  const nowMin = d.getHours() * 60 + d.getMinutes();
  const showNowLine = nowMin >= DAY_START * 60 && nowMin <= DAY_END * 60;
  const nowTop = ((nowMin - DAY_START * 60) / 60) * HOUR_PX;

  const hours = Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i);

  return (
    <>
      {/* ── Header card ─────────────────────────────────────── */}
      <section className="glass card">
        <div className="spread">
          <div className="center" style={{ minWidth: 0 }}>
            <span className="itile itile--accent itile--lg"><Icon name="clock" size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">{t("schedule.title")}</h2>
              <p className="meta" style={{ marginTop: 3 }}>
                <span className="num">{yearFilter} · {secFilter} · {semFilter}</span> — {t("ui.scheduleSub")}
              </p>
            </div>
          </div>
          <div className="row" style={{ gap: 8, flex: "0 0 auto" }}>
            <div className="seg">
              <button type="button" className={`seg-btn${view === "week" ? " is-on" : ""}`} onClick={() => setView("week")}>{t("common.week")}</button>
              <button type="button" className={`seg-btn${view === "list" ? " is-on" : ""}`} onClick={() => setView("list")}>{t("common.list")}</button>
            </div>
            {canManageSchedule && (
              <button type="button" className="btn btn--accent btn--sm" onClick={openCreate}>
                <Icon name="plus" size={14} /> {t("schedule.addSession")}
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="stack-sm" style={{ marginTop: 16 }}>
          <div className="pill-row">
            {YEARS.map((y) => (
              <button key={y} type="button" className={`pill${yearFilter === y ? " is-on" : ""}`}
                onClick={() => { setYearFilter(y); setSecFilter("G1"); }}>{y}</button>
            ))}
          </div>
          <div className="pill-row">
            {groups.map((g) => (
              <button key={g} type="button" className={`pill${secFilter === g ? " is-on" : ""}`}
                onClick={() => setSecFilter(g)}>{g}</button>
            ))}
            <span style={{ width: 1, height: 18, background: "var(--brd)", margin: "0 4px" }} />
            {SEMS.map((s) => (
              <button key={s} type="button" className={`pill${semFilter === s ? " is-on" : ""}`}
                onClick={() => setSemFilter(s)}>{s}</button>
            ))}
          </div>
          <div className="pill-row" style={{ gap: 14, marginTop: 2 }}>
            {[["cours", TONE.cours, "Cours"], ["td", TONE.td, "TD"], ["tp", TONE.tp, "TP"], ["cancelled", TONE.cancelled, t("schedule.cancelled")]].map(([k, c, l]) => (
              <span key={k} className="micro" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span className="dot-live" style={{ background: c, width: 7, height: 7 }} />{l}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Week grid ───────────────────────────────────────── */}
      {loading ? (
        <section className="glass card"><SkeletonCard lines={6} /></section>
      ) : view === "week" ? (
        <section className="glass card">
          <div className="scroll-x">
            <div className="wk">
              <div className="wk-hours">
                {hours.map((h) => <div key={h} className="wk-hour num">{pad(h)}:00</div>)}
              </div>

              {byDay.map((col) => {
                const isToday = col.idx === todayIdx;
                return (
                  <div key={col.idx} className="wk-day">
                    <div className={`wk-dayhead${isToday ? " is-today" : ""}`}>{DAY_SHORT?.[col.idx] || col.day}</div>
                    <div className="wk-col" style={{ height: hours.length * HOUR_PX }}>
                      {hours.map((h, i) => <span key={h} className="wk-line" style={{ top: i * HOUR_PX }} />)}

                      {col.slots.map((s) => {
                        const start = toMin(s.startTime), end = toMin(s.endTime);
                        const top = ((start - DAY_START * 60) / 60) * HOUR_PX + 4;
                        const height = Math.max(28, ((end - start) / 60) * HOUR_PX - 8);
                        const tone = toneOf(s.type, s.cancelled);
                        const mine = canManageSchedule;
                        return (
                          <div key={s._id} className="wk-ev" title={`${s.course} · ${s.room}`}
                            style={{
                              top, height,
                              background: `linear-gradient(150deg, ${rgba(tone, 0.42)}, ${rgba(tone, 0.18)})`,
                              opacity: s.cancelled ? 0.55 : 1,
                              cursor: mine ? "pointer" : "default",
                            }}
                            onClick={mine ? () => openEdit(s) : undefined}>
                            <b style={{ textDecoration: s.cancelled ? "line-through" : "none" }}>{s.course}</b>
                            <i className="num">{s.startTime} · {s.room}</i>
                          </div>
                        );
                      })}

                      {isToday && showNowLine && <span className="wk-now" style={{ top: nowTop }} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {slots.length === 0 && <div className="empty"><Icon name="clock" size={26} /><p>{t("schedule.noSlots")}</p></div>}
        </section>
      ) : (
        /* ── List / agenda view ────────────────────────────── */
        <div className="grid grid-2">
          {byDay.map((col) => (
            <section key={col.idx} className="glass card">
              <div className="card-head card-head--tight">
                <h3 className="h3" style={{ color: col.idx === todayIdx ? "var(--accent)" : undefined }}>{col.day}</h3>
                <span className="micro num">{col.slots.length}</span>
              </div>
              {col.slots.length === 0 ? (
                <p className="meta" style={{ padding: "6px 2px" }}>{t("ui.none")}</p>
              ) : (
                <ul className="stack-sm">
                  {col.slots.map((s) => {
                    const tone = toneOf(s.type, s.cancelled);
                    return (
                      <li key={s._id} className="lrow" style={{ opacity: s.cancelled ? 0.6 : 1 }}>
                        <span className="lrow-bar" style={{ background: tone }} />
                        <span className="lrow-time num">{s.startTime}</span>
                        <span className="lrow-main">
                          <span className="lrow-title" style={{ textDecoration: s.cancelled ? "line-through" : "none" }}>{s.course}</span>
                          <span className="lrow-meta">{s.room} · {s.professor}</span>
                        </span>
                        <span className="tag" style={{ background: `${tone}26`, borderColor: "transparent", color: tone }}>
                          {(s.type || "").toUpperCase()}
                        </span>
                        {canManageSchedule && (
                          <span className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                            <button type="button" className="xbtn" title={t("common.edit")} onClick={() => openEdit(s)}><Icon name="edit" size={13} /></button>
                            {s.cancelled
                              ? <button type="button" className="xbtn" title={t("schedule.restoreSession")} onClick={() => handleRestore(s._id)}><Icon name="check" size={13} /></button>
                              : <button type="button" className="xbtn" title={t("schedule.cancelSession")} onClick={() => setShowCancel(s._id)}><Icon name="x" size={13} /></button>}
                            <button type="button" className="xbtn" title={t("common.delete")} onClick={() => setConfirmDel(s._id)}><Icon name="trash" size={13} /></button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {/* ── Create / edit modal ─────────────────────────────── */}
      {showModal && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <form className="glass modal modal--wide" onSubmit={handleSubmit}>
            <div className="modal-head">
              <h3 className="h2">{editSlot ? t("schedule.editSession") : t("schedule.addSession")}</h3>
              <button type="button" className="xbtn" onClick={() => setShowModal(false)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label>{t("schedule.course")}</label>
                <input className="input" required value={form.course} placeholder={t("schedule.coursePlaceholder")}
                  onChange={(e) => setForm({ ...form, course: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("schedule.code")}</label>
                <input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("schedule.room")}</label>
                <input className="input" required value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("schedule.professor")}</label>
                <input className="input" required value={form.professor} onChange={(e) => setForm({ ...form, professor: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("schedule.type")}</label>
                <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {TYPES.map((x) => <option key={x} value={x}>{x.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t("schedule.day")}</label>
                <select className="select" value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })}>
                  {DAYS.map((day, i) => <option key={day} value={i}>{day}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t("schedule.year")}</label>
                <select className="select" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                  {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t("schedule.group")}</label>
                <select className="select" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                  {(YEAR_GROUPS[form.year] || groups).map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t("schedule.semester")}</label>
                <select className="select" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                  {SEMS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t("schedule.start")}</label>
                <input className="input num" type="time" required value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("schedule.end")}</label>
                <input className="input num" type="time" required value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </div>
            </div>

            <div className="modal-foot">
              <button type="submit" className="btn btn--accent">{t("common.save")}</button>
              <button type="button" className="btn btn--ghost" onClick={() => setShowModal(false)}>{t("common.cancel")}</button>
            </div>
          </form>
        </div>
      )}

      {/* ── Cancel-session modal ────────────────────────────── */}
      {showCancel && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowCancel(null)}>
          <div className="glass modal" style={{ maxWidth: 430 }}>
            <div className="modal-head">
              <h3 className="h3">{t("schedule.cancelSession")}</h3>
              <button type="button" className="xbtn" onClick={() => setShowCancel(null)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>
            <p className="body">{t("schedule.cancelNotify")}</p>
            <div className="field" style={{ marginTop: 14 }}>
              <label>{t("schedule.reason")}</label>
              <textarea className="textarea" value={cancelNote} onChange={(e) => setCancelNote(e.target.value)} />
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn--danger" onClick={() => handleCancel(showCancel)}>{t("schedule.confirm")}</button>
              <button type="button" className="btn btn--ghost" onClick={() => setShowCancel(null)}>{t("common.cancel")}</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)} danger loading={deleting}
        title={t("schedule.deleteConfirm")}
        confirmLabel={t("common.delete")}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </>
  );
}
