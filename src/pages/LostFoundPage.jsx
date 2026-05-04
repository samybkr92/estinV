import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useDebounce } from "../hooks/useDebounce.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";
import { PackageSearch, Plus, X, Upload, Search, Pencil } from "lucide-react";
import { useUi } from "../context/UiContext.jsx";

const API = import.meta.env.VITE_API_URL || "";
const getPhotoUrl = (path) => {
  if (!path) return null;
  // If it's a Cloudinary URL, return as is
  if (path.includes("res.cloudinary.com")) return path;
  
  // Clean up any old hardcoded localhost/127.0.0.1 links from the DB
  let cleanPath = path.replace(/^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+):5000\/?/, "/");
  if (cleanPath.startsWith("http") && !cleanPath.includes("res.cloudinary.com")) {
      // If it's still a full URL but NOT Cloudinary, it's likely a broken local link
      cleanPath = "/" + cleanPath.split("/").slice(3).join("/");
  }
  if (!cleanPath.startsWith("/")) cleanPath = "/" + cleanPath;

  const url = `${API}${cleanPath}`;
  return url;
};

// Global debug helper for the user
window.DEBUG_ESTINVENTS = () => {
    console.log("--- APP DIAGNOSTICS ---");
    console.log("API Base:", API);
    console.log("Current Origin:", window.location.origin);
    console.log("User in Storage:", !!localStorage.getItem("estinvents_user"));
    console.log("-----------------------");
};
const CATEGORIES = ["all","electronics","clothing","documents","keys","bag","other"];

const EMPTY_FORM = { type:"lost", title:"", description:"", category:"other", location:"", reporterName:"", contactEmail:"" };

export default function LostFoundPage() {
  const { user, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang } = useUi();

  const [items,       setItems]      = useState([]);
  const [loading,     setLoading]    = useState(true);
  const [typeFilter,  setTypeFilter] = useState("all");
  const [catFilter,   setCatFilter]  = useState("all");
  const [searchRaw,   setSearchRaw]  = useState("");
  const search = useDebounce(searchRaw, 300);
  const [showModal,   setShowModal]  = useState(false);
  const [editItem,    setEditItem]   = useState(null);
  const [submitting,  setSubmitting] = useState(false);
  const [confirmDel,  setConfirmDel] = useState(null);
  const [deleting,    setDeleting]   = useState(false);
  const [preview,     setPreview]    = useState(null);
  const fileRef = useRef(null);
  const [file,  setFile] = useState(null);
  const [form,  setForm] = useState({ ...EMPTY_FORM, reporterName: user?.name||"", contactEmail: user?.email||"" });

  useEffect(() => {
    const p = new URLSearchParams();
    if (typeFilter !== "all") p.set("type", typeFilter);
    if (catFilter  !== "all") p.set("category", catFilter);
    fetch(`${API}/api/lost-found?${p}`)
      .then(r=>r.json())
      .then(data=>setItems(Array.isArray(data)?data:[]))
      .catch(()=>setItems([]))
      .finally(()=>setLoading(false));
  }, [typeFilter, catFilter]);

  const handleFile = (e) => {
    const f = e.target.files[0]; if(!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ ...EMPTY_FORM, reporterName: user?.name||"", contactEmail: user?.email||"" });
    setFile(null); setPreview(null);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({ type:item.type, title:item.title, description:item.description||"", category:item.category, location:item.location||"", reporterName:item.reporterName||"", contactEmail:item.contactEmail });
    setFile(null); setPreview(item.photoUrl ? getPhotoUrl(item.photoUrl) : null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editItem) {
        const res  = await fetch(`${API}/api/lost-found/${editItem._id}`, {
          method:"PUT", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, requesterEmail:user?.email, requesterRole:user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setItems(p=>p.map(i=>i._id===editItem._id?data:i)); toast(t("profile.saved"),"success"); setShowModal(false); }
        else toast(data.error||t("common.error"),"error");
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k,v])=>fd.append(k,v));
        if (file) fd.append("photo",file);
        const res  = await fetch(`${API}/api/lost-found`,{method:"POST",body:fd});
        const data = await res.json();
        if (res.ok) { setItems(p=>[data,...p]); toast(t("lostFound.report"),"success"); setShowModal(false); }
        else toast(data.error||t("common.error"),"error");
      }
    } catch { toast(t("login.serverOffline"),"error"); }
    finally { setSubmitting(false); }
  };

  const markResolved = async (id) => {
    try {
      await fetch(`${API}/api/lost-found/${id}`, {
        method:"PUT", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ status:"resolved", resolvedAt:new Date(), requesterEmail:user?.email, requesterRole:user?.role }),
      });
    } catch {}
    setItems(p=>p.filter(i=>i._id!==id));
    toast(t("lostFound.markResolved"),"success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/lost-found/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email||"")}&requesterRole=${user?.role||""}`, {method:"DELETE"});
      if (!res.ok) { const d=await res.json(); toast(d.error||t("common.notAuthorized"),"error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setItems(p=>p.filter(i=>i._id!==confirmDel));
    toast(t("common.delete"),"info");
    setConfirmDel(null); setDeleting(false);
  };

  const filtered = items.filter(it => {
    if (!search) return true;
    const q = search.toLowerCase();
    return it.title?.toLowerCase().includes(q) || it.description?.toLowerCase().includes(q) || it.location?.toLowerCase().includes(q);
  });

  const lostCount  = items.filter(i=>i.type==="lost").length;
  const foundCount = items.filter(i=>i.type==="found").length;

  return (
    <div className="page-grid lf-layout">
      <div className="lf-header card--wide" style={{gridColumn:"span 12"}}>
        <div className="lf-header-text">
          <h2 className="card-title" style={{fontSize:"1.4rem"}}>{t("lostFound.title")}</h2>
          <p className="card-subtitle">{t("dashboard.lostFoundBannerSub")}</p>
        </div>
        <div className="lf-header-stats">
          <div className="lf-stat lf-stat--lost"><span className="lf-stat-num">{lostCount}</span><span className="lf-stat-label">{t("lostFound.statsLost")}</span></div>
          <div className="lf-stat lf-stat--found"><span className="lf-stat-num">{foundCount}</span><span className="lf-stat-label">{t("lostFound.statsFound")}</span></div>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus size={14} style={{marginRight:4}}/>{t("lostFound.reportItem")}</button>
      </div>

      <div style={{gridColumn:"span 12",display:"flex",flexDirection:"column",gap:".55rem"}}>
        <div className="events-search-bar" style={{maxWidth:380}}>
          <Search size={13} color="var(--text-muted)"/>
          <input className="events-search-input" placeholder={t("common.search")} value={searchRaw} onChange={e=>setSearchRaw(e.target.value)}/>
          {searchRaw&&<button className="events-search-clear" onClick={()=>setSearchRaw("")}><X size={12}/></button>}
        </div>
        <div style={{display:"flex",flexWrap:"wrap",gap:".35rem"}}>
          {["all","lost","found"].map(tp=>(
            <button key={tp} className={`filter-pill${typeFilter===tp?" filter-pill--active":""}`} onClick={()=>setTypeFilter(tp)}>
              {tp==="all" ? t("lostFound.all") : tp==="lost" ? t("lostFound.lost") : t("lostFound.found")}
            </button>
          ))}
          <span style={{width:1,height:20,background:"var(--border)",margin:"0 .2rem"}}/>
          {CATEGORIES.map(c=>(
            <button key={c} className={`filter-pill filter-pill--sm${catFilter===c?" filter-pill--active":""}`} onClick={()=>setCatFilter(c)}>{t(`lostFound.categories.${c}`)}</button>
          ))}
        </div>
      </div>

      <div className="lf-grid" style={{gridColumn:"span 12"}}>
        {loading && [1,2,3,4].map(i=><SkeletonCard key={i} lines={4}/>)}
        {!loading && filtered.length===0 && (
          <div className="lf-empty">
            <PackageSearch size={44} color="var(--text-muted)"/>
            <p>{searchRaw?`${t("events.noResults")} "${searchRaw}"`:t("lostFound.noItems")}</p>
            <button className="btn-primary" style={{marginTop:".5rem"}} onClick={openCreate}><Plus size={13} style={{marginRight:4}}/>{t("lostFound.reportItem")}</button>
          </div>
        )}
        {!loading && filtered.map(item=>(
          <article key={item._id} className={`card lf-card lf-card--${item.type}`}>
            {item.photoUrl && (
              <div style={{ position: "relative" }}>
                <img 
                  src={getPhotoUrl(item.photoUrl)} 
                  alt={item.title} 
                  className="lf-card-photo" 
                  crossOrigin="anonymous"
                  onError={(e) => {
                    console.error("Image failed:", e.target.src);
                    e.target.src = "https://images.unsplash.com/photo-1595079676339-1534802ad6cf?w=400&q=80";
                  }}
                />
                <div style={{ 
                  fontSize: "10px", 
                  color: "#ef4444", 
                  fontWeight: "800",
                  padding: "4px", 
                  background: "rgba(255,255,255,0.9)",
                  border: "1px solid #ef4444",
                  wordBreak: "break-all",
                  zIndex: 100,
                  position: "relative"
                }}>
                  DEBUG URL: {getPhotoUrl(item.photoUrl)}
                </div>
              </div>
            )}
            <div className="lf-card-body">
              <div className="lf-card-top">
                <span className={`lf-type-badge lf-type-badge--${item.type}`}>{item.type==="lost"?t("lostFound.lost"):t("lostFound.found")}</span>
                <span className="lf-cat-badge">{t(`lostFound.categories.${item.category}`) || item.category}</span>
              </div>
              <div style={{ color:"red", fontWeight:"bold", fontSize:"12px", border:"2px solid red", padding:"5px", margin:"5px 0" }}>
                DEBUG URL: {getPhotoUrl(item.photoUrl)}
                <br/>
                VERSION: {new Date().toLocaleTimeString()}
              </div>
              <h3 className="lf-card-title">{item.title}</h3>
              <p className="lf-card-desc">{item.description}</p>
              <div className="lf-card-meta">
                {item.location && <span>📍 {item.location}</span>}
                <span>👤 {item.reporterName}</span>
                <span>🕐 {new Date(item.createdAt).toLocaleDateString(lang==="ar"?"ar-DZ":lang==="fr"?"fr-FR":"en-GB")}</span>
              </div>
              {item.contactEmail && (
                <a href={`mailto:${item.contactEmail}`} className="lf-contact-link">
                  ✉ {t("lostFound.contactReporter")}
                </a>
              )}
              {isOwnerOf(item.contactEmail) && (
                <div style={{display:"flex",gap:".4rem",marginTop:8,flexWrap:"wrap"}}>
                  <button className="btn-chip btn-chip--ghost" style={{fontSize:".76rem"}} onClick={()=>openEdit(item)}>
                    <Pencil size={11}/> {t("lostFound.editItem")}
                  </button>
                  <button className="btn-chip btn-chip--ghost" style={{fontSize:".76rem",color:"#22c55e",borderColor:"rgba(34,197,94,.3)"}} onClick={()=>markResolved(item._id)}>
                    ✓ {t("lostFound.markResolved")}
                  </button>
                  <button className="btn-chip btn-chip--ghost" style={{fontSize:".76rem",color:"#ef4444",borderColor:"rgba(239,68,68,.2)"}} onClick={()=>setConfirmDel(item._id)}>
                    <X size={11}/>
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowModal(false)}>
          <div className="card modal-content lf-modal">
            <div className="modal-header">
              <h3 className="card-title">{editItem?t("lostFound.editItem"):t("lostFound.reportItem")}</h3>
              <button className="modal-close" onClick={()=>setShowModal(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              {!editItem && (
                <div className="field-group">
                  <label className="field-label">{t("lostFound.type")}</label>
                  <div className="role-pill-row">
                    <button type="button" className={`role-pill${form.type==="lost"?" role-pill--active":""}`} onClick={()=>setForm(f=>({...f,type:"lost"}))}>{t("lostFound.iLost")}</button>
                    <button type="button" className={`role-pill${form.type==="found"?" role-pill--active":""}`} onClick={()=>setForm(f=>({...f,type:"found"}))}>{t("lostFound.iFound")}</button>
                  </div>
                </div>
              )}
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("admin.title2")} *</label>
                  <div className="field-input-wrapper"><input className="field-input" required placeholder={t("lostFound.title")} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("lostFound.category")}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                      {CATEGORIES.filter(c=>c!=="all").map(c=><option key={c} value={c}>{t(`lostFound.categories.${c}`)}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">{t("lostFound.description")}</label>
                <div className="field-input-wrapper"><textarea className="field-input field-textarea" rows={3} placeholder={t("lostFound.description")} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
              </div>
              <div className="field-group">
                <label className="field-label">{t("lostFound.location")}</label>
                <div className="field-input-wrapper"><input className="field-input" placeholder={t("lostFound.location")} value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))}/></div>
              </div>
              {!editItem && (
                <div className="field-group">
                  <label className="field-label">{t("lostFound.photo")} <span style={{fontWeight:400,color:"var(--text-muted)"}}>{t("lostFound.optional")}</span></label>
                  <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleFile}/>
                  {preview
                    ? <div className="lf-photo-preview"><img src={preview} alt="preview"/><button type="button" onClick={()=>{setFile(null);setPreview(null);}}><X size={12}/></button></div>
                    : <button type="button" className="lf-upload-btn" onClick={()=>fileRef.current.click()}><Upload size={14}/>{t("lostFound.photo")}</button>
                  }
                </div>
              )}
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("lostFound.yourName")}</label>
                  <div className="field-input-wrapper"><input className="field-input" value={form.reporterName} onChange={e=>setForm(f=>({...f,reporterName:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("lostFound.contactEmail")}</label>
                  <div className="field-input-wrapper"><input className="field-input" type="email" value={form.contactEmail} onChange={e=>setForm(f=>({...f,contactEmail:e.target.value}))}/></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn-primary" disabled={submitting}>{submitting?t("common.loading"):editItem?t("common.save"):t("lostFound.submit")}</button>
                <button type="button" className="btn-chip btn-chip--ghost" onClick={()=>setShowModal(false)}>{t("common.cancel")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={t("lostFound.deleteConfirm")}
        message={t("events.deleteMsg")}
        confirmLabel={t("common.delete")} danger loading={deleting}
        onConfirm={handleDelete} onCancel={()=>setConfirmDel(null)}
      />
    </div>
  );
}
