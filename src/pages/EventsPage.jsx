import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { useDebounce } from "../hooks/useDebounce.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonEventGrid } from "../components/Skeleton.jsx";
import { Plus, X, Calendar, MapPin, Users, Lock, Search, Pencil } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const KINDS = ["all","workshop","conference","sports","cultural","academic","club","announcement"];
const KIND_COLORS = { workshop:"#0ea5e9", conference:"#6366f1", sports:"#22c55e", cultural:"#ec4899", academic:"#f97316", club:"#00e5cc", announcement:"#a855f7" };

const EMPTY_FORM = { title:"", kind:"club", datetime:"", location:"", description:"" };

function timeLabel(dt, lang) {
  const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
  return new Date(dt).toLocaleString(locale,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
}

export default function EventsPage() {
  const { user, canCreateEvent, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang } = useUi();

  const [events,     setEvents]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState("all");
  const [searchRaw,  setSearchRaw]  = useState("");
  const search   = useDebounce(searchRaw, 300);
  const [showModal,  setShowModal]  = useState(false);
  const [editEvent,  setEditEvent]  = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);
  const [registered, setRegistered] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("estin_registered")||"[]")); }
    catch { return new Set(); }
  });
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    fetch(`${API}/api/events`)
      .then(r=>r.json())
      .then(data => {
        if (Array.isArray(data)) {
          const cutoff = Date.now() - 24*3600000;
          setEvents(data.filter(ev => new Date(ev.datetime).getTime() > cutoff));
        }
      })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  }, []);

  useEffect(() => {
    localStorage.setItem("estin_registered", JSON.stringify([...registered]));
  }, [registered]);

  useEffect(() => {
    fetch(`${API}/api/events/cleanup/past`, {method:"DELETE"}).catch(()=>{});
  }, []);

  const openCreate = () => { setEditEvent(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit   = (ev) => {
    setEditEvent(ev);
    const dt = ev.datetime ? new Date(ev.datetime).toISOString().slice(0,16) : "";
    setForm({ title:ev.title, kind:ev.kind, datetime:dt, location:ev.location, description:ev.description||"" });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editEvent) {
        const res  = await fetch(`${API}/api/events/${editEvent._id}`, {
          method:"PUT", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, requesterEmail:user?.email, requesterRole:user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setEvents(p=>p.map(ev=>ev._id===editEvent._id?data:ev)); toast(t("profile.saved"),"success"); setShowModal(false); }
        else toast(data.error||t("common.error"),"error");
      } else {
        const res  = await fetch(`${API}/api/events`, {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, ownerEmail:user?.email, ownerName:user?.name }),
        });
        const data = await res.json();
        if (res.ok) {
          const cutoff = Date.now() - 24*3600000;
          if (new Date(data.datetime).getTime() > cutoff) setEvents(p=>[data,...p]);
          toast(t("events.createEvent"),"success");
          setShowModal(false); setForm(EMPTY_FORM);
        } else toast(data.error||t("common.error"),"error");
      }
    } catch { toast(t("login.serverOffline"),"error"); }
    finally { setSubmitting(false); }
  };

  const handleRegister = async (id) => {
    if (registered.has(id)) return;
    try {
      await fetch(`${API}/api/events/${id}/register`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ email:user?.email, name:user?.name }),
      });
    } catch {}
    setRegistered(p=>new Set([...p,id]));
    setEvents(p=>p.map(ev=>ev._id===id?{...ev,registrations:[...(ev.registrations||[]),{email:user?.email}]}:ev));
    toast(t("events.registered"),"success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/events/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email||"")}&requesterRole=${user?.role||""}`,{method:"DELETE"});
      if (!res.ok) { const d=await res.json(); toast(d.error||t("common.notAuthorized"),"error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setEvents(p=>p.filter(ev=>ev._id!==confirmDel));
    toast(t("common.delete"),"info");
    setConfirmDel(null); setDeleting(false);
  };

  const displayed = useMemo(() => {
    let list = filter==="all" ? events : events.filter(ev=>ev.kind===filter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(ev=>ev.title?.toLowerCase().includes(q)||ev.location?.toLowerCase().includes(q)||ev.description?.toLowerCase().includes(q));
    }
    return list.sort((a,b)=>new Date(a.datetime)-new Date(b.datetime));
  }, [events, filter, search]);

  const upcoming = events.filter(ev=>new Date(ev.datetime)>new Date()).length;

  return (
    <div className="page-grid events-layout">
      <main className="events-main">
        <div className="events-header">
          <div>
            <h2 className="card-title" style={{fontSize:"1.4rem"}}>{t("events.title")}</h2>
            <p className="card-subtitle">{upcoming} {t("common.upcoming")}</p>
          </div>
          {canCreateEvent
            ? <button className="btn-primary" onClick={openCreate}><Plus size={14} style={{marginRight:4}}/>{t("events.createEvent")}</button>
            : <div className="events-club-notice"><Lock size={12}/><span>{t("landing.ecosystemSub")}</span></div>
          }
        </div>

        <div className="events-search-bar">
          <Search size={13} color="var(--text-muted)"/>
          <input className="events-search-input" placeholder={t("common.search")} value={searchRaw} onChange={e=>setSearchRaw(e.target.value)}/>
          {searchRaw&&<button className="events-search-clear" onClick={()=>setSearchRaw("")}><X size={12}/></button>}
        </div>

        <nav className="events-filter">
          {KINDS.map(k=>(
            <button key={k} className={`filter-pill${filter===k?" filter-pill--active":""}`} onClick={()=>setFilter(k)}>
              {k === "all" ? t("common.all") : t(`lostFound.categories.${k}`) || k}
            </button>
          ))}
        </nav>

        {loading
          ? <SkeletonEventGrid count={6}/>
          : displayed.length===0
            ? <div className="lf-empty" style={{minHeight:200}}>
                <Calendar size={40} color="var(--text-muted)"/>
                <p>{searchRaw?`${t("events.noResults")} "${searchRaw}"`:t("events.noEvents")}</p>
                {canCreateEvent&&<button className="btn-primary" style={{marginTop:".5rem"}} onClick={openCreate}><Plus size={13} style={{marginRight:4}}/>{t("events.createEvent")}</button>}
              </div>
            : <div className="events-grid">
                {displayed.map(ev=>{
                  const isReg   = registered.has(ev._id)||(ev.registrations||[]).some(r=>r.email===user?.email);
                  const owner   = isOwnerOf(ev.ownerEmail);
                  const color   = KIND_COLORS[ev.kind]||"var(--primary)";
                  return (
                    <article key={ev._id} className="card event-card">
                      <div className="event-card-stripe" style={{backgroundColor:color}}/>
                      <div className="event-card-body">
                        <div className="event-card-top">
                          <span className="pill pill--tiny pill--outline" style={{borderColor:color,color}}>{t(`lostFound.categories.${ev.kind}`) || ev.kind}</span>
                          {owner&&(
                            <>
                              <button className="event-delete-btn" title={t("common.edit")} onClick={()=>openEdit(ev)}><Pencil size={11}/></button>
                              <button className="event-delete-btn" title={t("common.delete")} onClick={()=>setConfirmDel(ev._id)}><X size={11}/></button>
                            </>
                          )}
                        </div>
                        <h3 className="event-card-title">{ev.title}</h3>
                        {ev.description&&<p className="event-card-desc">{ev.description}</p>}
                        <div className="event-card-details">
                          <span><Calendar size={11}/> {timeLabel(ev.datetime, lang)}</span>
                          <span><MapPin size={11}/> {ev.location}</span>
                          <span><Users size={11}/> {(ev.registrations||[]).length} {t("admin.registered")}</span>
                        </div>
                        <button
                          className={`btn-chip${isReg?" btn-chip--ghost":""}`}
                          style={{marginTop:8,width:"100%"}} disabled={isReg}
                          onClick={()=>handleRegister(ev._id)}>
                          {isReg?t("events.registered"):t("events.register")}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
        }
      </main>

      <aside className="events-sidebar card">
        <h3 className="card-title">{t("attendance.today")}</h3>
        <p className="card-subtitle">{events.length} {t("common.all")}</p>
        <div className="events-sidebar-stats" style={{marginTop:".8rem"}}>
          {Object.entries(KIND_COLORS).map(([kind,color])=>{
            const count = events.filter(e=>e.kind===kind).length;
            return count>0?(
              <div key={kind} className="events-sidebar-stat">
                <span className="events-sidebar-dot" style={{backgroundColor:color}}/>
                <span>{t(`lostFound.categories.${kind}`) || kind}</span>
                <span className="events-sidebar-count">{count}</span>
              </div>
            ):null;
          })}
        </div>
      </aside>

      {showModal&&canCreateEvent&&(
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowModal(false)}>
          <div className="card modal-content">
            <div className="modal-header">
              <h3 className="card-title">{editEvent?t("events.editEvent"):t("events.createEvent")}</h3>
              <button className="modal-close" onClick={()=>setShowModal(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="field-group">
                <label className="field-label">{t("admin.title2")} *</label>
                <div className="field-input-wrapper"><input className="field-input" required placeholder={t("admin.title2")} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
              </div>
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("lostFound.category")}</label>
                  <div className="field-input-wrapper"><select className="field-input" value={form.kind} onChange={e=>setForm(f=>({...f,kind:e.target.value}))}>{KINDS.filter(k=>k!=="all").map(k=><option key={k} value={k}>{t(`lostFound.categories.${k}`) || k}</option>)}</select></div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("lostFound.location")} *</label>
                  <div className="field-input-wrapper"><input className="field-input" required placeholder={t("lostFound.location")} value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))}/></div>
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">{t("admin.date")} *</label>
                <div className="field-input-wrapper"><input className="field-input" type="datetime-local" required value={form.datetime} onChange={e=>setForm(f=>({...f,datetime:e.target.value}))}/></div>
              </div>
              <div className="field-group">
                <label className="field-label">{t("lostFound.description")}</label>
                <div className="field-input-wrapper"><textarea className="field-input field-textarea" rows={3} placeholder={t("lostFound.description")} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn-primary" disabled={submitting}>{submitting?t("common.loading"):editEvent?t("common.save"):t("news.publish")}</button>
                <button type="button" className="btn-chip btn-chip--ghost" onClick={()=>setShowModal(false)}>{t("common.cancel")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)} title={t("events.deleteConfirm")} message={t("events.deleteMsg")}
        confirmLabel={t("common.delete")} danger loading={deleting}
        onConfirm={handleDelete} onCancel={()=>setConfirmDel(null)}
      />
    </div>
  );
}
