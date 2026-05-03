import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { SkeletonTable } from "../components/Skeleton.jsx";
import { Plus, X, BarChart2, Info, Pencil } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const EMPTY_FORM = {
  professorName:"", professorEmail:"",
  department:"", course:"", room:"",
  startTime:"08:00", endTime:"09:30",
  status:"present", delayMinutes:0, notes:"",
};

export default function AttendancePage() {
  const { user, canManageAttendance, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t } = useUi();

  const [records,    setRecords]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split("T")[0]);
  const [showModal,  setShowModal]  = useState(false);
  const [editRec,    setEditRec]    = useState(null);
  const [saving,     setSaving]     = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);

  const [selectedId, setSelectedId] = useState("");
  const [selStatus,  setSelStatus]  = useState("present");
  const [delayMin,   setDelayMin]   = useState(0);
  const [panelNotes, setPanelNotes] = useState("");

  const [form, setForm] = useState({
    ...EMPTY_FORM,
    professorName:  canManageAttendance ? (user?.name  || "") : "",
    professorEmail: canManageAttendance ? (user?.email || "") : "",
    department:     user?.department || "",
  });

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/attendance?date=${dateFilter}`)
      .then(r => r.json())
      .then(data => setRecords(Array.isArray(data) ? data : []))
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [dateFilter]);

  const openCreate = () => {
    setEditRec(null);
    setForm({ ...EMPTY_FORM, professorName:user?.name||"", professorEmail:user?.email||"", department:user?.department||"" });
    setShowModal(true);
  };
  const openEdit = (rec) => {
    setEditRec(rec);
    setForm({ professorName:rec.professorName, professorEmail:rec.professorEmail||"", department:rec.department||"", course:rec.course||"", room:rec.room||"", startTime:rec.startTime||"08:00", endTime:rec.endTime||"09:30", status:rec.status, delayMinutes:rec.delayMinutes||0, notes:rec.notes||"" });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editRec) {
        const res  = await fetch(`${API}/api/attendance/${editRec._id}`, {
          method:"PUT", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, requesterEmail:user?.email, requesterRole:user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setRecords(p => p.map(r => r._id===editRec._id ? data : r)); toast(t("attendance.editRecord")+" ✓","success"); }
        else toast(data.error||"Erreur","error");
      } else {
        const res  = await fetch(`${API}/api/attendance`, {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, sessionDate:dateFilter }),
        });
        const data = await res.json();
        if (res.ok) { setRecords(p => [data,...p]); toast(t("attendance.addRecord")+" ✓","success"); }
        else toast(data.error||"Erreur","error");
      }
      setShowModal(false);
    } catch { toast(t("common.loading"),"error"); }
    finally { setSaving(false); }
  };

  const handleQuickUpdate = async () => {
    if (!selectedId) { toast(t("attendance.professor"),"warning"); return; }
    const body = { status:selStatus, delayMinutes:delayMin, notes:panelNotes, requesterEmail:user?.email, requesterRole:user?.role };
    try { await fetch(`${API}/api/attendance/${selectedId}`, { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body) }); }
    catch {}
    setRecords(p => p.map(r => r._id===selectedId ? {...r,...body} : r));
    toast(t("attendance.updateStatus")+" ✓","success");
    setSelectedId(""); setPanelNotes("");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/attendance/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email||"")}&requesterRole=${user?.role||""}`, {method:"DELETE"});
      if (!res.ok) { const d=await res.json(); toast(d.error||"Non autorisé","error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setRecords(p => p.filter(r => r._id !== confirmDel));
    toast(t("common.delete")+" ✓","info");
    setConfirmDel(null); setDeleting(false);
  };

  const presentCount   = records.filter(r => r.status==="present").length;
  const delayedCount   = records.filter(r => r.status==="delayed").length;
  const cancelledCount = records.filter(r => r.status==="cancelled").length;

  return (
    <div className="page-grid attendance-layout">
      <section className="card attendance-main">
        <header className="card-header">
          <div>
            <h2 className="card-title">{t("attendance.title")}</h2>
            <p className="card-subtitle">{dateFilter}</p>
          </div>
          <div className="attendance-header-right">
            <input type="date" className="field-input" style={{ padding:".4rem .7rem", borderRadius:"var(--r-md)", border:"1px solid var(--border)", background:"var(--bg-alt)", color:"var(--text)", fontSize:".85rem" }}
              value={dateFilter} onChange={e => setDateFilter(e.target.value)}/>
            {canManageAttendance && (
              <button className="btn-primary" style={{ padding:".5rem 1rem" }} onClick={openCreate}>
                <Plus size={13} style={{marginRight:4}}/>{t("attendance.addRecord")}
              </button>
            )}
          </div>
        </header>

        {/* Stats */}
        <div className="attendance-stats-row">
          {[
            { l:t("common.all"),                   v:records.length,  c:"var(--text)" },
            { l:t("attendance.present"),            v:presentCount,    c:"#22c55e" },
            { l:t("attendance.delayed"),            v:delayedCount,    c:"#f59e0b" },
            { l:t("attendance.cancelled"),          v:cancelledCount,  c:"#ef4444" },
          ].map(s => (
            <div key={s.l} className="attendance-stat-card">
              <BarChart2 size={17} color={s.c}/>
              <p className="attendance-number" style={{ color:s.c }}>{s.v}</p>
              <p className="attendance-label">{s.l}</p>
            </div>
          ))}
        </div>

        {loading ? <SkeletonTable rows={5} cols={canManageAttendance?6:5}/> : records.length === 0
          ? <div className="db-empty" style={{ padding:"3rem" }}><BarChart2 size={36}/><p>{t("attendance.noRecords")}</p></div>
          : <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>{t("attendance.professor")}</th>
                    <th>{t("attendance.department")}</th>
                    <th>{t("attendance.course")}</th>
                    <th>{t("attendance.room")}</th>
                    <th>{t("attendance.start")}</th>
                    <th>{t("attendance.status")}</th>
                    {canManageAttendance && <th>{t("admin.actions")}</th>}
                  </tr>
                </thead>
                <tbody>
                  {records.map(row => (
                    <tr key={row._id}>
                      <td style={{ fontWeight:500 }}>{row.professorName}</td>
                      <td>{row.department||"—"}</td>
                      <td>{row.course||"—"}</td>
                      <td>{row.room||"—"}</td>
                      <td>{row.startTime||"—"}</td>
                      <td><StatusBadge status={row.status} delayMinutes={row.delayMinutes}/></td>
                      {canManageAttendance && (
                        <td>
                          <div style={{ display:"flex", gap:4 }}>
                            {isOwnerOf(row.professorEmail) && (
                              <>
                                <button className="btn-chip btn-chip--ghost" style={{ padding:".2rem .5rem", fontSize:".72rem" }} onClick={() => openEdit(row)}>
                                  <Pencil size={10}/>
                                </button>
                                <button className="btn-chip btn-chip--ghost" style={{ padding:".2rem .4rem", fontSize:".72rem", color:"#ef4444", borderColor:"rgba(239,68,68,.25)" }} onClick={() => setConfirmDel(row._id)}>
                                  <X size={10}/>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        }
      </section>

      {/* ── Right Panel — uses CSS vars, NOT hardcoded dark colors ── */}
      <aside className="card attendance-panel-themed">
        {canManageAttendance ? (
          <>
            <h3 className="card-title">{t("attendance.updateStatus")}</h3>
            <p className="card-subtitle" style={{ marginBottom:"1rem" }}>
              {t("attendance.notes")}
            </p>
            <div style={{ display:"flex", flexDirection:"column", gap:".7rem" }}>
              <label className="field-label">{t("attendance.professor")}</label>
              <div className="field-input-wrapper">
                <select className="field-input" value={selectedId} onChange={e => setSelectedId(e.target.value)}>
                  <option value="">{t("attendance.choose")}</option>
                  {records.map(r => <option key={r._id} value={r._id}>{r.professorName} · {r.course||r.department}</option>)}
                </select>
              </div>
              <label className="field-label">{t("attendance.status")}</label>
              <div className="status-toggle-row">
                {["present","delayed","cancelled"].map(s => (
                  <button key={s} type="button" className={`status-toggle-themed${selStatus===s?" status-toggle-themed--active":""}`} onClick={() => setSelStatus(s)}>
                    {t(`attendance.${s}`)}
                  </button>
                ))}
              </div>
              {selStatus==="delayed" && (
                <div>
                  <label className="field-label">{t("attendance.delay")}</label>
                  <div className="field-input-wrapper">
                    <input className="field-input" type="number" min={0} max={120} value={delayMin} onChange={e => setDelayMin(Number(e.target.value))}/>
                  </div>
                </div>
              )}
              <label className="field-label">{t("attendance.notes")}</label>
              <div className="field-input-wrapper">
                <textarea className="field-input field-textarea" rows={2} value={panelNotes} onChange={e => setPanelNotes(e.target.value)} placeholder={t("attendance.reason")}/>
              </div>
              <button className="btn-primary btn-primary--full" onClick={handleQuickUpdate} disabled={!selectedId}>
                {t("attendance.updateStatus")}
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign:"center", padding:"1rem 0" }}>
            <Info size={32} color="var(--primary)" style={{ margin:"0 auto 1rem", display:"block" }}/>
            <h3 className="card-title">{t("attendance.today")}</h3>
            <p className="card-subtitle" style={{ marginBottom:"1.2rem" }}>{dateFilter}</p>
            {[{l:t("attendance.present"),v:presentCount,c:"#22c55e"},{l:t("attendance.delayed"),v:delayedCount,c:"#f59e0b"},{l:t("attendance.cancelled"),v:cancelledCount,c:"#ef4444"}].map(s => (
              <div key={s.l} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:".5rem .8rem", borderRadius:"var(--r-lg)", background:"var(--surface-soft)", marginBottom:".4rem", border:"1px solid var(--border)" }}>
                <span style={{ color:s.c, fontWeight:600 }}>{s.l}</span>
                <span style={{ fontWeight:700, color:"var(--text)" }}>{s.v}</span>
              </div>
            ))}
          </div>
        )}

        {records.length > 0 && (
          <section style={{ marginTop:"1.2rem", paddingTop:"1rem", borderTop:"1px solid var(--border)" }}>
            <h4 style={{ margin:"0 0 .7rem", fontSize:".85rem", fontWeight:600, color:"var(--text)" }}>{t("attendance.activity")}</h4>
            <ul className="list-vertical">
              {records.slice(0,4).map(r => (
                <li key={r._id} className="list-vertical-item">
                  <div className={`avatar-circle avatar-circle--${r.status==="present"?"green":r.status==="delayed"?"amber":"red"}`}/>
                  <div className="list-vertical-text">
                    <p className="list-primary">{r.professorName}</p>
                    <p className="list-secondary">{r.course||r.department||"—"}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="card modal-content">
            <div className="modal-header">
              <h3 className="card-title">{editRec ? t("attendance.editRecord") : t("attendance.addRecord")}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("attendance.professor")} *</label>
                  <div className="field-input-wrapper"><input className="field-input" required value={form.professorName} onChange={e=>setForm(f=>({...f,professorName:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("attendance.department")}</label>
                  <div className="field-input-wrapper"><input className="field-input" value={form.department} onChange={e=>setForm(f=>({...f,department:e.target.value}))}/></div>
                </div>
              </div>
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("attendance.course")}</label>
                  <div className="field-input-wrapper"><input className="field-input" value={form.course} onChange={e=>setForm(f=>({...f,course:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("attendance.room")}</label>
                  <div className="field-input-wrapper"><input className="field-input" value={form.room} onChange={e=>setForm(f=>({...f,room:e.target.value}))}/></div>
                </div>
              </div>
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("attendance.start")}</label>
                  <div className="field-input-wrapper"><input className="field-input" type="time" value={form.startTime} onChange={e=>setForm(f=>({...f,startTime:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("attendance.status")}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
                      <option value="present">{t("attendance.present")}</option>
                      <option value="delayed">{t("attendance.delayed")}</option>
                      <option value="cancelled">{t("attendance.cancelled")}</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? t("common.loading") : editRec ? t("common.save") : t("attendance.addRecord")}
                </button>
                <button type="button" className="btn-chip btn-chip--ghost" onClick={() => setShowModal(false)}>{t("common.cancel")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={t("attendance.editRecord")+" — "+t("common.delete")}
        message={t("events.deleteMsg")}
        confirmLabel={t("common.delete")} danger loading={deleting}
        onConfirm={handleDelete} onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}
