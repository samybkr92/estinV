import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";
import { Clock, Plus, X, AlertCircle, CheckCircle, Calendar, Pencil } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const DAYS_FR = ["Lundi","Mardi","Mercredi","Jeudi","Dimanche"];
const DAYS_EN = ["Monday","Tuesday","Wednesday","Thursday","Sunday"];
const YEARS   = ["1CP","2CP","1CS","2CS","3CS"];
const SEMS    = ["S1","S2"];
const SPECS   = [
  { key:"CS",  fr:"Cybersécurité",          en:"Cybersecurity" },
  { key:"AI",  fr:"Intelligence Artificielle", en:"Artificial Intelligence" },
  { key:"IOT", fr:"Internet des Objets",     en:"Internet of Things" },
];
const TYPES   = ["lecture","td","tp"];
const TYPE_COLORS = { lecture:"#0ea5e9", td:"#6366f1", tp:"#f97316" };

// Groups per year
const YEAR_GROUPS = {
  "1CP": Array.from({length:12},(_,i)=>`G${i+1}`),
  "2CP": Array.from({length:10},(_,i)=>`G${i+1}`),
  "1CS": Array.from({length:8}, (_,i)=>`G${i+1}`),
  "2CS": Array.from({length:6}, (_,i)=>`G${i+1}`),
  "3CS": Array.from({length:6}, (_,i)=>`G${i+1}`),
};

export default function SchedulePage() {
  const { user, canManageSchedule, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang } = useUi();
  const isFr = lang === "fr";

  const DAYS = isFr ? DAYS_FR : DAYS_EN;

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
    course:"", code:"",
    professor: canManageSchedule ? (user?.name || "") : "",
    professorEmail: canManageSchedule ? (user?.email || "") : "",
    room:"", section: secFilter, year: yearFilter,
    dayOfWeek:0, startTime:"08:00", endTime:"09:30",
    type:"lecture", semester: semFilter, speciality: null,
    ownerEmail: user?.email || "",
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setLoading(true);
    const p = new URLSearchParams({ year:yearFilter, section:secFilter, semester:semFilter });
    fetch(`${API}/api/schedule?${p}`)
      .then(r => r.json())
      .then(data => setSlots(Array.isArray(data) ? data : []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [yearFilter, secFilter, semFilter]);

  const openCreate = () => { setEditSlot(null); setForm(emptyForm); setShowModal(true); };
  const openEdit   = (slot) => {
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
        const res  = await fetch(`${API}/api/schedule/${editSlot._id}`, {
          method:"PUT", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, requesterEmail:user?.email, requesterRole:user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setSlots(p => p.map(s => s._id===editSlot._id ? data : s)); toast(isFr?"Modifié !":"Updated!","success"); }
        else toast(data.error||"Erreur","error");
      } else {
        const res  = await fetch(`${API}/api/schedule`, {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, ownerEmail: user?.email }),
        });
        const data = await res.json();
        if (res.ok) { setSlots(p => [...p, data]); toast(isFr?"Séance ajoutée !":"Session added!","success"); }
        else toast(data.error||"Erreur","error");
      }
      setShowModal(false);
    } catch { toast(isFr?"Serveur inaccessible.":"Server unreachable.","error"); }
  };

  const handleCancel = async (id) => {
    try {
      await fetch(`${API}/api/schedule/${id}`, {
        method:"PUT", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ cancelled:true, cancelNote, requesterEmail:user?.email, requesterRole:user?.role }),
      });
    } catch {}
    setSlots(p => p.map(s => s._id===id ? {...s, cancelled:true, cancelNote} : s));
    toast(isFr?"Séance annulée.":"Session cancelled.","warning");
    setShowCancel(null); setCancelNote("");
  };

  const handleRestore = async (id) => {
    try {
      await fetch(`${API}/api/schedule/${id}`, {
        method:"PUT", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ cancelled:false, cancelNote:"", requesterEmail:user?.email, requesterRole:user?.role }),
      });
    } catch {}
    setSlots(p => p.map(s => s._id===id ? {...s, cancelled:false, cancelNote:""} : s));
    toast(isFr?"Séance rétablie.":"Session restored.","success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetch(`${API}/api/schedule/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email||"")}&requesterRole=${user?.role||""}`, {method:"DELETE"});
    } catch {}
    setSlots(p => p.filter(s => s._id !== confirmDel));
    toast(isFr?"Supprimé.":"Deleted.","info");
    setConfirmDel(null); setDeleting(false);
  };

  const byDay = DAYS.map((day, idx) => ({
    day,
    slots: slots.filter(s => s.dayOfWeek === idx).sort((a,b) => a.startTime.localeCompare(b.startTime)),
  }));

  return (
    <div className="page-grid">
      <div style={{ gridColumn:"span 12" }}>
        {/* Header */}
        <div className="schedule-page-header">
          <div>
            <h2 className="card-title" style={{ fontSize:"1.4rem" }}>{t("schedule.title")}</h2>
            <p className="card-subtitle">{yearFilter} · {secFilter} · {semFilter}</p>
          </div>
          {canManageSchedule && (
            <button className="btn-primary" onClick={openCreate}>
              <Plus size={14} style={{marginRight:4}}/>{t("schedule.addSession")}
            </button>
          )}
        </div>

        {/* Year / Group / Semester filters */}
        <div className="schedule-filters">
          <div style={{ display:"flex", gap:".35rem", flexWrap:"wrap" }}>
            {YEARS.map(y => (
              <button key={y}
                className={`filter-pill${yearFilter===y?" filter-pill--active":""}`}
                onClick={() => { setYearFilter(y); setSecFilter("G1"); }}>
                {y}
              </button>
            ))}
          </div>
          <div style={{ display:"flex", gap:".35rem", flexWrap:"wrap", alignItems:"center" }}>
            {groups.map(g => (
              <button key={g}
                className={`filter-pill filter-pill--sm${secFilter===g?" filter-pill--active":""}`}
                onClick={() => setSecFilter(g)}>
                {g}
              </button>
            ))}
            <span style={{ width:1, height:18, background:"var(--border)", margin:"0 .25rem" }}/>
            {SEMS.map(s => (
              <button key={s}
                className={`filter-pill${semFilter===s?" filter-pill--active":""}`}
                onClick={() => setSemFilter(s)}>
                {s}
              </button>
            ))}
            <span style={{ marginLeft:"auto", display:"flex", gap:".35rem" }}>
              <button className={`filter-pill${view==="week"?" filter-pill--active":""}`} onClick={() => setView("week")}>{t("common.week")}</button>
              <button className={`filter-pill${view==="list"?" filter-pill--active":""}`} onClick={() => setView("list")}>{t("common.list")}</button>
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="schedule-legend">
          {TYPES.map(tp => (
            <span key={tp} className="schedule-legend-item">
              <span className="schedule-legend-dot" style={{ backgroundColor:TYPE_COLORS[tp] }}/>
              {tp.toUpperCase()}
            </span>
          ))}
          <span className="schedule-legend-item">
            <span className="schedule-legend-dot" style={{ backgroundColor:"#ef4444" }}/>
            {isFr?"ANNULÉ":"CANCELLED"}
          </span>
        </div>

        {/* Content */}
        {loading ? <SkeletonCard lines={6}/> : slots.length === 0 ? (
          <div className="db-empty" style={{ padding:"4rem 2rem" }}>
            <Calendar size={44} color="var(--text-muted)"/>
            <p>{t("schedule.noSlots")}</p>
            {canManageSchedule && (
              <button className="btn-primary" style={{ marginTop:".75rem" }} onClick={openCreate}>
                <Plus size={13} style={{marginRight:4}}/>{t("schedule.addSession")}
              </button>
            )}
          </div>
        ) : view === "week" ? (
          <div className="schedule-week-grid">
            {byDay.map(({ day, slots:ds }) => (
              <div key={day} className="schedule-day-col">
                <div className="schedule-day-header">{day}</div>
                <div className="schedule-day-body">
                  {ds.length === 0
                    ? <div className="schedule-empty-day">{isFr?"Libre":"Free"}</div>
                    : ds.map(slot => (
                      <div key={slot._id} className={`schedule-slot${slot.cancelled?" schedule-slot--cancelled":""}`}
                        style={{ borderLeftColor: slot.cancelled ? "#ef4444" : TYPE_COLORS[slot.type] || "var(--primary)" }}>
                        <div className="schedule-slot-time"><Clock size={10}/>{slot.startTime}–{slot.endTime}</div>
                        <p className="schedule-slot-course">{slot.course}</p>
                        <p className="schedule-slot-sub">{slot.room}·{slot.professor}</p>
                        <span className="schedule-slot-type"
                          style={{ backgroundColor: slot.cancelled ? "#ef4444" : TYPE_COLORS[slot.type] }}>
                          {slot.cancelled ? (isFr?"ANNULÉ":"CANCELLED") : slot.type?.toUpperCase()}
                        </span>
                        {slot.cancelled && slot.cancelNote && (
                          <p className="schedule-slot-cancel-note">⚠ {slot.cancelNote}</p>
                        )}
                        {isOwnerOf(slot.ownerEmail) && (
                          <div className="schedule-slot-actions">
                            <button className="slot-action-btn slot-action-btn--delete" onClick={() => setEditSlot(null) || openEdit(slot)}>
                              <Pencil size={10}/>
                            </button>
                            {slot.cancelled
                              ? <button className="slot-action-btn slot-action-btn--restore" onClick={() => handleRestore(slot._id)}>
                                  <CheckCircle size={10}/>{t("schedule.restoreSession")}
                                </button>
                              : <button className="slot-action-btn slot-action-btn--cancel" onClick={() => setShowCancel(slot._id)}>
                                  <AlertCircle size={10}/>{isFr?"Annuler":"Cancel"}
                                </button>
                            }
                            <button className="slot-action-btn slot-action-btn--delete" onClick={() => setConfirmDel(slot._id)}>
                              <X size={10}/>
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  }
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="schedule-list-view">
            {byDay.map(({ day, slots:ds }) => ds.length > 0 && (
              <div key={day} className="schedule-list-day">
                <h3 className="schedule-list-day-title">{day}</h3>
                {ds.map(slot => (
                  <div key={slot._id} className={`card schedule-list-item${slot.cancelled?" schedule-list-item--cancelled":""}`}>
                    <div className="schedule-list-time">
                      <Clock size={13} color={slot.cancelled?"#ef4444":TYPE_COLORS[slot.type]}/>
                      <span>{slot.startTime}–{slot.endTime}</span>
                    </div>
                    <div className="schedule-list-info">
                      <p className="schedule-list-course">{slot.course}</p>
                      <p className="schedule-list-sub">{slot.room} · {slot.professor} · {slot.code}</p>
                      {slot.cancelled && slot.cancelNote && (
                        <p className="schedule-list-cancel-note">⚠ {slot.cancelNote}</p>
                      )}
                    </div>
                    <span className="schedule-slot-type"
                      style={{ backgroundColor: slot.cancelled?"#ef4444":TYPE_COLORS[slot.type], alignSelf:"flex-start" }}>
                      {slot.cancelled?(isFr?"ANNULÉ":"CANCELLED"):slot.type?.toUpperCase()}
                    </span>
                    {isOwnerOf(slot.ownerEmail) && (
                      <div className="schedule-slot-actions">
                        <button className="slot-action-btn slot-action-btn--cancel" style={{borderColor:"#6366f1",color:"#6366f1"}} onClick={() => openEdit(slot)}>
                          <Pencil size={11}/>
                        </button>
                        {slot.cancelled
                          ? <button className="slot-action-btn slot-action-btn--restore" onClick={() => handleRestore(slot._id)}>
                              <CheckCircle size={11}/>
                            </button>
                          : <button className="slot-action-btn slot-action-btn--cancel" onClick={() => setShowCancel(slot._id)}>
                              <AlertCircle size={11}/>
                            </button>
                        }
                        <button className="slot-action-btn slot-action-btn--delete" onClick={() => setConfirmDel(slot._id)}>
                          <X size={11}/>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="card modal-content">
            <div className="modal-header">
              <h3 className="card-title">{editSlot ? t("schedule.editSession") : t("schedule.addSession")}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{isFr?"Matière":"Course"} *</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" required placeholder={isFr?"ex. Algèbre linéaire":"e.g. Linear Algebra"} value={form.course} onChange={e=>setForm(f=>({...f,course:e.target.value}))}/>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Code</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" placeholder="ex. ALG102" value={form.code} onChange={e=>setForm(f=>({...f,code:e.target.value}))}/>
                  </div>
                </div>
              </div>
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{isFr?"Professeur":"Professor"}</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" value={form.professor} onChange={e=>setForm(f=>({...f,professor:e.target.value}))}/>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">{isFr?"Salle":"Room"}</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" placeholder="ex. SM2" value={form.room} onChange={e=>setForm(f=>({...f,room:e.target.value}))}/>
                  </div>
                </div>
              </div>
              <div className="form-row-3">
                <div className="field-group">
                  <label className="field-label">{isFr?"Jour":"Day"}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.dayOfWeek} onChange={e=>setForm(f=>({...f,dayOfWeek:Number(e.target.value)}))}>
                      {DAYS.map((d,i) => <option key={d} value={i}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">{isFr?"Début":"Start"}</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" type="time" value={form.startTime} onChange={e=>setForm(f=>({...f,startTime:e.target.value}))}/>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">{isFr?"Fin":"End"}</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" type="time" value={form.endTime} onChange={e=>setForm(f=>({...f,endTime:e.target.value}))}/>
                  </div>
                </div>
              </div>
              <div className="form-row-3">
                <div className="field-group">
                  <label className="field-label">Type</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
                      {TYPES.map(tp => <option key={tp}>{tp.toUpperCase()}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">{isFr?"Année":"Year"}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.year} onChange={e=>setForm(f=>({...f,year:e.target.value}))}>
                      {YEARS.map(y => <option key={y}>{y}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">{isFr?"Groupe":"Group"}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.section} onChange={e=>setForm(f=>({...f,section:e.target.value}))}>
                      {(YEAR_GROUPS[form.year] || YEAR_GROUPS["1CS"]).map(g => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              {["2CS","3CS"].includes(form.year) && (
                <div className="field-group">
                  <label className="field-label">{isFr?"Spécialité":"Speciality"}</label>
                  <div className="role-pill-row">
                    {SPECS.map(s => (
                      <button key={s.key} type="button"
                        className={`role-pill${form.speciality===s.key?" role-pill--active":""}`}
                        onClick={() => setForm(f=>({...f,speciality:s.key}))}>
                        {isFr ? s.fr : s.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="modal-footer">
                <button type="submit" className="btn-primary">{editSlot?(isFr?"Enregistrer":"Save"):(isFr?"Ajouter":"Add")}</button>
                <button type="button" className="btn-chip btn-chip--ghost" onClick={() => setShowModal(false)}>{t("common.cancel")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel modal */}
      {showCancel && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowCancel(null)}>
          <div className="card modal-content" style={{ maxWidth:380 }}>
            <div className="modal-header">
              <h3 className="card-title">{t("schedule.cancelSession")}</h3>
              <button className="modal-close" onClick={() => setShowCancel(null)}><X size={18}/></button>
            </div>
            <p className="card-subtitle" style={{ marginBottom:"1rem" }}>
              {isFr?"Les étudiants seront notifiés.":"Students will be notified of this cancellation."}
            </p>
            <div className="field-input-wrapper">
              <textarea className="field-input field-textarea" rows={3}
                placeholder={isFr?"Motif (optionnel)…":"Reason (optional)…"}
                value={cancelNote} onChange={e => setCancelNote(e.target.value)}/>
            </div>
            <div className="modal-footer" style={{ marginTop:"1rem" }}>
              <button className="btn-primary" style={{ background:"#f97316", boxShadow:"0 6px 20px rgba(249,115,22,.3)" }}
                onClick={() => handleCancel(showCancel)}>
                {isFr?"Confirmer l'annulation":"Confirm Cancellation"}
              </button>
              <button className="btn-chip btn-chip--ghost" onClick={() => setShowCancel(null)}>{t("common.back")}</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={isFr?"Supprimer cette séance ?":"Delete this session?"}
        message={isFr?"Cette action est irréversible.":"This cannot be undone."}
        confirmLabel={t("common.delete")} danger loading={deleting}
        onConfirm={handleDelete} onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}
