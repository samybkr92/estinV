import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";
import { Newspaper, Plus, X, Pencil } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const CATEGORIES = ["announcement","academic","achievement","sports","culture","event"];
const CAT_COLORS = { announcement:"#00e5cc", academic:"#0ea5e9", achievement:"#22c55e", sports:"#f97316", culture:"#6366f1", event:"#ec4899" };

function timeAgo(d, lang) {
  const diff=Date.now()-new Date(d).getTime(), h=Math.floor(diff/3600000), day=Math.floor(diff/86400000);
  if (lang === "ar") {
    if(h<1)return"الآن";if(h<24)return`منذ ${h} ساعة`;if(day<7)return day===1?"أمس":`منذ ${day} أيام`;
    return new Date(d).toLocaleDateString("ar-DZ",{day:"numeric",month:"short"});
  }
  if (lang === "fr") {
    if(h<1)return"À l'instant";if(h<24)return`il y a ${h}h`;if(day<7)return day===1?"Hier":`il y a ${day} jours`;
    return new Date(d).toLocaleDateString("fr-FR",{day:"numeric",month:"short"});
  }
  if(h<1)return"Just now";if(h<24)return`${h}h ago`;if(day<7)return day===1?"Yesterday":`${day} days ago`;
  return new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
}

const EMPTY_FORM = { title:"", excerpt:"", content:"", category:"announcement", featured:false };

export default function NewsPage() {
  const { user, canPostNews, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang } = useUi();

  const [articles,  setArticles]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editItem,  setEditItem]  = useState(null);
  const [confirmDel,setConfirmDel]= useState(null);
  const [deleting,  setDeleting]  = useState(false);
  const [submitting,setSubmitting]= useState(false);
  const [email,     setEmail]     = useState("");
  const [subbed,    setSubbed]    = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  // Category names per language
  const CAT_NAME = {
    announcement: { fr:"Annonce",    en:"Announcement", ar:"إعلان"     },
    academic:     { fr:"Académique", en:"Academic",     ar:"أكاديمي"   },
    achievement:  { fr:"Réussite",   en:"Achievement",  ar:"إنجاز"     },
    sports:       { fr:"Sports",     en:"Sports",       ar:"رياضة"     },
    culture:      { fr:"Culture",    en:"Culture",      ar:"ثقافة"     },
    event:        { fr:"Événement",  en:"Event",        ar:"فعالية"    },
  };
  const catLabel = (c) => CAT_NAME[c]?.[lang] || CAT_NAME[c]?.fr || c;

  useEffect(()=>{
    fetch(`${API}/api/news`).then(r=>r.json())
      .then(data=>setArticles(Array.isArray(data)?data:[]))
      .catch(()=>setArticles([])).finally(()=>setLoading(false));
  },[]);

  const openCreate = () => { setEditItem(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit   = (a)  => { setEditItem(a);  setForm({ title:a.title, excerpt:a.excerpt||"", content:a.content||"", category:a.category, featured:!!a.featured }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editItem) {
        const res  = await fetch(`${API}/api/news/${editItem._id}`,{
          method:"PUT",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...form,requesterEmail:user?.email,requesterRole:user?.role}),
        });
        const data = await res.json();
        if(res.ok){ setArticles(p=>p.map(a=>a._id===editItem._id?data:a)); toast(t("news.editArticle")+" ✓","success"); }
        else toast(data.error||"Erreur","error");
      } else {
        const res  = await fetch(`${API}/api/news`,{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...form,author:user?.name||"Auteur",authorEmail:user?.email||""}),
        });
        const data = await res.json();
        if(res.ok){ setArticles(p=>[data,...p]); toast(t("news.postArticle")+" ✓","success"); }
        else toast(data.error||"Erreur","error");
      }
      setShowModal(false);
    } catch { toast("Erreur serveur","error"); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/news/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email||"")}&requesterRole=${user?.role||""}`,{method:"DELETE"});
      if(!res.ok){ const d=await res.json(); toast(d.error||"Refusé","error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setArticles(p=>p.filter(a=>a._id!==confirmDel));
    toast(t("common.delete")+" ✓","info"); setConfirmDel(null); setDeleting(false);
  };

  const featured  = articles.find(a=>a.featured)||articles[0];
  const displayed = articles.filter(a=>a._id!==featured?._id&&(filter==="all"||a.category===filter));

  return (
    <div className="news-page-shell">

      {/* ── Featured / Empty state ── */}
      {loading?(
        <div style={{gridColumn:"span 12"}}><SkeletonCard lines={5}/></div>
      ):featured?(
        <section className="card news-hero">
          <div className="news-hero-media" style={{background:`linear-gradient(135deg,${CAT_COLORS[featured.category]||"#00e5cc"}44,${CAT_COLORS[featured.category]||"#0ea5e9"}99)`}}>
            <Newspaper size={52} color={CAT_COLORS[featured.category]||"var(--primary)"} style={{opacity:.4}}/>
          </div>
          <div className="news-hero-body">
            <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:".5rem",flexWrap:"wrap"}}>
              <span className="pill pill--tiny" style={{background:CAT_COLORS[featured.category]||"var(--primary)",color:"#fff"}}>{catLabel(featured.category)}</span>
              <span className="card-subtitle" style={{fontSize:".76rem"}}>{timeAgo(featured.publishedAt, lang)}</span>
              {isOwnerOf(featured.authorEmail)&&<button className="event-delete-btn" style={{marginLeft:"auto"}} onClick={()=>openEdit(featured)}><Pencil size={11}/></button>}
              {isOwnerOf(featured.authorEmail)&&<button className="event-delete-btn" onClick={()=>setConfirmDel(featured._id)}><X size={12}/></button>}
            </div>
            <h2 className="card-title" style={{fontSize:"1.2rem",lineHeight:1.35}}>{featured.title}</h2>
            <p className="card-subtitle">{featured.excerpt}</p>
          </div>
        </section>
      ):(
        /* ── Empty state: button fills full card width ── */
        <div className="card" style={{gridColumn:"span 12"}}>
          <div className="db-empty">
            <Newspaper size={44} color="var(--text-muted)"/>
            <p>{t("news.noArticles")}</p>
            {canPostNews && (
              <button className="btn-primary" style={{marginTop:".75rem",width:"100%",maxWidth:320}} onClick={openCreate}>
                <Plus size={14} style={{marginRight:5}}/>{t("news.firstArticle")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Two-column row: recent + sidebar ── */}
      <div className="news-columns-row">

        {/* ── Recent articles ── */}
        <section className="card news-recent">
        <div className="card-header card-header--subtle">
          <h3 className="card-title">{t("news.recentArticles")}</h3>
          <div style={{display:"flex",gap:".3rem",flexWrap:"wrap"}}>
            <button className={`filter-pill filter-pill--sm${filter==="all"?" filter-pill--active":""}`} onClick={()=>setFilter("all")}>{t("common.all")}</button>
            {CATEGORIES.map(c=>(
              <button key={c} className={`filter-pill filter-pill--sm${filter===c?" filter-pill--active":""}`} onClick={()=>setFilter(c)}>{catLabel(c)}</button>
            ))}
          </div>
        </div>
        {loading
          ?<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:".85rem",marginTop:".75rem"}}>{[1,2,3,4].map(i=><SkeletonCard key={i} lines={3}/>)}</div>
          :displayed.length===0
            ?<div className="db-empty" style={{padding:"2rem"}}><Newspaper size={30} color="var(--text-muted)"/><p>{t("news.noCategory")}</p></div>
            :<div className="news-recent-grid" style={{marginTop:".75rem"}}>
              {displayed.map(a=>(
                <article key={a._id} className="news-card">
                  <div className="news-card-thumb" style={{background:`linear-gradient(135deg,${CAT_COLORS[a.category]||"var(--primary)"}44,${CAT_COLORS[a.category]||"#0ea5e9"}88)`}}/>
                  <div className="news-card-body">
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      <span className="pill pill--ghost pill--tiny">{catLabel(a.category)}</span>
                      {isOwnerOf(a.authorEmail)&&<button className="event-delete-btn" style={{marginLeft:"auto"}} onClick={()=>openEdit(a)}><Pencil size={10}/></button>}
                      {isOwnerOf(a.authorEmail)&&<button className="event-delete-btn" onClick={()=>setConfirmDel(a._id)}><X size={11}/></button>}
                    </div>
                    <h4 className="news-card-title">{a.title}</h4>
                    {a.excerpt&&<p style={{fontSize:".78rem",color:"var(--text-muted)",margin:".2rem 0",display:"-webkit-box",WebkitLineClamp:2,overflow:"hidden",WebkitBoxOrient:"vertical"}}>{a.excerpt}</p>}
                    <p className="news-card-meta">{timeAgo(a.publishedAt, lang)} · {a.author}</p>
                  </div>
                </article>
              ))}
            </div>
        }
      </section>

        {/* ── Sidebar ── */}
        <aside className="card news-sidebar">
        {canPostNews && (
          <button className="btn-primary btn-primary--full" style={{marginBottom:"1.2rem"}} onClick={openCreate}>
            <Plus size={14} style={{marginRight:5}}/>{t("news.postArticle")}
          </button>
        )}

        <section className="news-trending" style={{flex:1}}>
          <div className="card-header"><h3 className="card-title">{t("news.trending")}</h3><Newspaper size={14} color="var(--text-muted)"/></div>
          {articles.length===0
            ?<p className="card-subtitle">{t("news.noArticles")}</p>
            :<ol className="news-trending-list">
              {articles.slice(0,4).map((a,i)=>(
                <li key={a._id} style={{display:"flex",gap:".5rem"}}>
                  <span style={{fontWeight:700,color:"var(--primary)",minWidth:16}}>{i+1}.</span>
                  <span>{a.title}</span>
                </li>
              ))}
            </ol>
          }
        </section>

        <section className="news-briefing">
          <h3 className="card-title">{t("news.weeklyBriefing")}</h3>
          <p className="card-subtitle">{t("news.receiveNews")}</p>
          {subbed
            ?<div className="profile-saved-toast" style={{marginTop:".8rem"}}>{t("news.subscribed")}</div>
            :<>
              <div className="field-input-wrapper" style={{margin:".8rem 0 .6rem"}}>
                <input className="field-input" placeholder={t("news.yourEmail")} type="email" value={email} onChange={e=>setEmail(e.target.value)}/>
              </div>
              <button className="btn-primary btn-primary--full" onClick={()=>email&&setSubbed(true)}>{t("news.subscribe")}</button>
            </>
          }
        </section>
        </aside>

      </div>{/* end news-columns-row */}

      {/* ── Create / Edit Modal ── */}
      {showModal&&canPostNews&&(
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowModal(false)}>
          <div className="card modal-content" style={{maxWidth: 800, width: "100%"}}>
            <div className="modal-header">
              <h3 className="card-title">{editItem ? t("news.editArticle") : t("news.postArticle")}</h3>
              <button className="modal-close" onClick={()=>setShowModal(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="field-group">
                <label className="field-label">{t("news.title2") || t("admin.title2")} *</label>
                <div className="field-input-wrapper"><input className="field-input" required value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder={t("news.postArticle")}/></div>
              </div>
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">{t("news.category")}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                      {CATEGORIES.map(c=><option key={c} value={c}>{catLabel(c)}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-group" style={{justifyContent:"flex-end"}}>
                  <label className="field-label">{t("news.featured")}</label>
                  <div style={{display:"flex",alignItems:"center",gap:".5rem",marginTop:".4rem"}}>
                    <input type="checkbox" id="featured" checked={form.featured} onChange={e=>setForm(f=>({...f,featured:e.target.checked}))} style={{accentColor:"var(--primary)",width:16,height:16}}/>
                    <label htmlFor="featured" style={{fontSize:".85rem",cursor:"pointer"}}>{t("news.featured")}</label>
                  </div>
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">{t("news.summary")} *</label>
                <div className="field-input-wrapper"><textarea className="field-input field-textarea" rows={2} required value={form.excerpt} onChange={e=>setForm(f=>({...f,excerpt:e.target.value}))} placeholder={t("news.summary")}/></div>
              </div>
              <div className="field-group">
                <label className="field-label">{t("news.content")} *</label>
                <div className="field-input-wrapper"><textarea className="field-input field-textarea" rows={10} required value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))} placeholder={t("news.content")}/></div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? t("common.loading") : editItem ? t("common.save") : t("news.publish")}</button>
                <button type="button" className="btn-chip btn-chip--ghost" onClick={()=>setShowModal(false)}>{t("common.cancel")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={t("common.delete")}
        confirmLabel={t("common.delete")} danger loading={deleting}
        onConfirm={handleDelete} onCancel={()=>setConfirmDel(null)}
      />
    </div>
  );
}
