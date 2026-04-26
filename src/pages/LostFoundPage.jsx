import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useDebounce } from "../hooks/useDebounce.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";
import { PackageSearch, Plus, X, Upload, Search, Pencil } from "lucide-react";
import { useUi } from "../context/UiContext.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const CATEGORIES = ["all","electronics","clothing","documents","keys","bag","other"];
const CAT_FR     = { all:"Tous", electronics:"Électronique", clothing:"Vêtements", documents:"Documents", keys:"Clés", bag:"Sac", other:"Autre" };
const TYPES_FR   = { all:"Tout", lost:"🔴 Perdu", found:"🟢 Trouvé" };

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

  // Load items (no fake data — only real DB data)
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
    setFile(null); setPreview(item.photoUrl ? `${API}${item.photoUrl}` : null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editItem) {
        // Edit
        const res  = await fetch(`${API}/api/lost-found/${editItem._id}`, {
          method:"PUT", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ ...form, requesterEmail:user?.email, requesterRole:user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setItems(p=>p.map(i=>i._id===editItem._id?data:i)); toast(lang==="fr"?"Modifié !":"Updated!","success"); setShowModal(false); }
        else toast(data.error||"Erreur","error");
      } else {
        // Create
        const fd = new FormData();
        Object.entries(form).forEach(([k,v])=>fd.append(k,v));
        if (file) fd.append("photo",file);
        const res  = await fetch(`${API}/api/lost-found`,{method:"POST",body:fd});
        const data = await res.json();
        if (res.ok) { setItems(p=>[data,...p]); toast(lang==="fr"?"Signalement envoyé !":"Report submitted!","success"); setShowModal(false); }
        else toast(data.error||"Erreur","error");
      }
    } catch { toast(lang==="fr"?"Serveur inaccessible.":"Server unreachable.","error"); }
    finally { setSubmitting(false); }
  };

  // Mark resolved → backend deletes it automatically
  const markResolved = async (id) => {
    try {
      await fetch(`${API}/api/lost-found/${id}`, {
        method:"PUT", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ status:"resolved", resolvedAt:new Date(), requesterEmail:user?.email, requesterRole:user?.role }),
      });
    } catch {}
    // Remove from local list immediately (backend deletes it)
    setItems(p=>p.filter(i=>i._id!==id));
    toast(lang==="fr"?"Marqué comme résolu et supprimé.":"Marked resolved and removed.","success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/lost-found/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email||"")}&requesterRole=${user?.role||""}`, {method:"DELETE"});
      if (!res.ok) { const d=await res.json(); toast(d.error||"Non autorisé","error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setItems(p=>p.filter(i=>i._id!==confirmDel));
    toast(lang==="fr"?"Supprimé.":"Deleted.","info");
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
      {/* Header */}
      <div className="lf-header card--wide" style={{gridColumn:"span 12"}}>
        <div className="lf-header-text">
          <h2 className="card-title" style={{fontSize:"1.4rem"}}>{t("lostFound.title")}</h2>
          <p className="card-subtitle">Signalez un objet perdu ou consulter les objets trouvés sur le campus.</p>
        </div>
        <div className="lf-header-stats">
          <div className="lf-stat lf-stat--lost"><span className="lf-stat-num">{lostCount}</span><span className="lf-stat-label">Perdus</span></div>
          <div className="lf-stat lf-stat--found"><span className="lf-stat-num">{foundCount}</span><span className="lf-stat-label">Trouvés</span></div>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus size={14} style={{marginRight:4}}/>{t("lostFound.reportItem")}</button>
      </div>

      {/* Filters */}
      <div style={{gridColumn:"span 12",display:"flex",flexDirection:"column",gap:".55rem"}}>
        <div className="events-search-bar" style={{maxWidth:380}}>
          <Search size={13} color="var(--text-muted)"/>
          <input className="events-search-input" placeholder="Rechercher un objet…" value={searchRaw} onChange={e=>setSearchRaw(e.target.value)}/>
          {searchRaw&&<button className="events-search-clear" onClick={()=>setSearchRaw("")}><X size={12}/></button>}
        </div>
        <div style={{display:"flex",flexWrap:"wrap",gap:".35rem"}}>
          {["all","lost","found"].map(tp=>(
            <button key={tp} className={`filter-pill${typeFilter===tp?" filter-pill--active":""}`} onClick={()=>setTypeFilter(tp)}>{TYPES_FR[tp]}</button>
          ))}
          <span style={{width:1,height:20,background:"var(--border)",margin:"0 .2rem"}}/>
          {CATEGORIES.map(c=>(
            <button key={c} className={`filter-pill filter-pill--sm${catFilter===c?" filter-pill--active":""}`} onClick={()=>setCatFilter(c)}>{CAT_FR[c]}</button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="lf-grid" style={{gridColumn:"span 12"}}>
        {loading && [1,2,3,4].map(i=><SkeletonCard key={i} lines={4}/>)}
        {!loading && filtered.length===0 && (
          <div className="lf-empty">
            <PackageSearch size={44} color="var(--text-muted)"/>
            <p>{searchRaw?`Aucun résultat pour "${searchRaw}"`:t("lostFound.noItems")}</p>
            <button className="btn-primary" style={{marginTop:".5rem"}} onClick={openCreate}><Plus size={13} style={{marginRight:4}}/>Signaler un objet</button>
          </div>
        )}
        {!loading && filtered.map(item=>(
          <article key={item._id} className={`card lf-card lf-card--${item.type}`}>
            {item.photoUrl && <img src={`${API}${item.photoUrl}`} alt={item.title} className="lf-card-photo"/>}
            <div className="lf-card-body">
              <div className="lf-card-top">
                <span className={`lf-type-badge lf-type-badge--${item.type}`}>{item.type==="lost"?"PERDU":"TROUVÉ"}</span>
                <span className="lf-cat-badge">{CAT_FR[item.category]||item.category}</span>
              </div>
              <h3 className="lf-card-title">{item.title}</h3>
              <p className="lf-card-desc">{item.description}</p>
              <div className="lf-card-meta">
                {item.location && <span>📍 {item.location}</span>}
                <span>👤 {item.reporterName}</span>
                <span>🕐 {new Date(item.createdAt).toLocaleDateString("fr-FR")}</span>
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

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowModal(false)}>
          <div className="card modal-content lf-modal">
            <div className="modal-header">
              <h3 className="card-title">{editItem?"Modifier l'objet":"Signaler un objet"}</h3>
              <button className="modal-close" onClick={()=>setShowModal(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              {!editItem && (
                <div className="field-group">
                  <label className="field-label">Type</label>
                  <div className="role-pill-row">
                    <button type="button" className={`role-pill${form.type==="lost"?" role-pill--active":""}`} onClick={()=>setForm(f=>({...f,type:"lost"}))}>🔴 J'ai perdu</button>
                    <button type="button" className={`role-pill${form.type==="found"?" role-pill--active":""}`} onClick={()=>setForm(f=>({...f,type:"found"}))}>🟢 J'ai trouvé</button>
                  </div>
                </div>
              )}
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">Titre *</label>
                  <div className="field-input-wrapper"><input className="field-input" required placeholder="ex. Sac noir" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">Catégorie</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                      {CATEGORIES.filter(c=>c!=="all").map(c=><option key={c} value={c}>{CAT_FR[c]}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">Description</label>
                <div className="field-input-wrapper"><textarea className="field-input field-textarea" rows={3} placeholder="Décrivez l'objet en détail…" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
              </div>
              <div className="field-group">
                <label className="field-label">Lieu</label>
                <div className="field-input-wrapper"><input className="field-input" placeholder="ex. Bibliothèque, Salle 2B" value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))}/></div>
              </div>
              {!editItem && (
                <div className="field-group">
                  <label className="field-label">Photo <span style={{fontWeight:400,color:"var(--text-muted)"}}>(optionnel)</span></label>
                  <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleFile}/>
                  {preview
                    ? <div className="lf-photo-preview"><img src={preview} alt="preview"/><button type="button" onClick={()=>{setFile(null);setPreview(null);}}><X size={12}/></button></div>
                    : <button type="button" className="lf-upload-btn" onClick={()=>fileRef.current.click()}><Upload size={14}/>Télécharger une photo</button>
                  }
                </div>
              )}
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">Votre nom</label>
                  <div className="field-input-wrapper"><input className="field-input" value={form.reporterName} onChange={e=>setForm(f=>({...f,reporterName:e.target.value}))}/></div>
                </div>
                <div className="field-group">
                  <label className="field-label">E-mail de contact</label>
                  <div className="field-input-wrapper"><input className="field-input" type="email" value={form.contactEmail} onChange={e=>setForm(f=>({...f,contactEmail:e.target.value}))}/></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn-primary" disabled={submitting}>{submitting?"Envoi…":editItem?"Enregistrer":"Soumettre"}</button>
                <button type="button" className="btn-chip btn-chip--ghost" onClick={()=>setShowModal(false)}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title="Supprimer ce signalement ?"
        message="Cette action est irréversible."
        confirmLabel="Supprimer" danger loading={deleting}
        onConfirm={handleDelete} onCancel={()=>setConfirmDel(null)}
      />
    </div>
  );
}
