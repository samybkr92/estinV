import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi, rgba } from "../context/UiContext.jsx";
import { locale } from "../hooks/useNow.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonEventGrid } from "../components/Skeleton.jsx";
import Icon from "../components/Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";
const CATEGORIES = ["announcement", "academic", "achievement", "sports", "culture", "event"];
const CAT_META = {
  announcement: { color: "#34E0D2", icon: "flag"  },
  academic:     { color: "#4C8DFF", icon: "book"  },
  achievement:  { color: "#4FBF7B", icon: "spark" },
  sports:       { color: "#FF9451", icon: "ball"  },
  culture:      { color: "#9B7BFF", icon: "mic"   },
  event:        { color: "#FF7BA8", icon: "cal"   },
};
const metaOf = (c) => CAT_META[c] || CAT_META.announcement;

const CAT_NAME = {
  announcement: { fr: "Annonce",    en: "Announcement", ar: "إعلان"   },
  academic:     { fr: "Académique", en: "Academic",     ar: "أكاديمي" },
  achievement:  { fr: "Réussite",   en: "Achievement",  ar: "إنجاز"   },
  sports:       { fr: "Sports",     en: "Sports",       ar: "رياضة"   },
  culture:      { fr: "Culture",    en: "Culture",      ar: "ثقافة"   },
  event:        { fr: "Événement",  en: "Event",        ar: "فعالية"  },
};

function timeAgo(d, lang) {
  const diff = Date.now() - new Date(d).getTime();
  const h = Math.floor(diff / 3600000), day = Math.floor(diff / 86400000);
  if (lang === "ar") {
    if (h < 1) return "الآن";
    if (h < 24) return `منذ ${h} ساعة`;
    if (day < 7) return day === 1 ? "أمس" : `منذ ${day} أيام`;
  } else if (lang === "fr") {
    if (h < 1) return "À l'instant";
    if (h < 24) return `il y a ${h}h`;
    if (day < 7) return day === 1 ? "Hier" : `il y a ${day} jours`;
  } else {
    if (h < 1) return "Just now";
    if (h < 24) return `${h}h ago`;
    if (day < 7) return day === 1 ? "Yesterday" : `${day} days ago`;
  }
  return new Date(d).toLocaleDateString(locale(lang), { day: "numeric", month: "short" });
}

const EMPTY_FORM = { title: "", excerpt: "", content: "", category: "announcement", featured: false };

export default function NewsPage() {
  const { user, canPostNews, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang, isRTL } = useUi();

  const [articles,   setArticles]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState("all");
  const [showModal,  setShowModal]  = useState(false);
  const [editItem,   setEditItem]   = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [email,      setEmail]      = useState("");
  const [subbed,     setSubbed]     = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [reading,    setReading]    = useState(null);

  const catLabel = (c) => CAT_NAME[c]?.[lang] || CAT_NAME[c]?.fr || c;

  useEffect(() => {
    fetch(`${API}/api/news`).then((r) => r.json())
      .then((data) => setArticles(Array.isArray(data) ? data : []))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, []);

  const openCreate = () => { setEditItem(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (a) => {
    setEditItem(a);
    setForm({ title: a.title, excerpt: a.excerpt || "", content: a.content || "", category: a.category, featured: !!a.featured });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editItem) {
        const res = await fetch(`${API}/api/news/${editItem._id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, requesterEmail: user?.email, requesterRole: user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setArticles((p) => p.map((a) => (a._id === editItem._id ? data : a))); toast(t("news.editArticle"), "success"); }
        else toast(data.error || "Error", "error");
      } else {
        const res = await fetch(`${API}/api/news`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, author: user?.name || "", authorEmail: user?.email || "" }),
        });
        const data = await res.json();
        if (res.ok) { setArticles((p) => [data, ...p]); toast(t("news.postArticle"), "success"); }
        else toast(data.error || "Error", "error");
      }
      setShowModal(false);
    } catch { toast(t("login.serverOffline"), "error"); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/news/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email || "")}&requesterRole=${user?.role || ""}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json(); toast(d.error || "Not authorized", "error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setArticles((p) => p.filter((a) => a._id !== confirmDel));
    toast(t("common.delete"), "info"); setConfirmDel(null); setDeleting(false);
  };

  const featured  = articles.find((a) => a.featured) || articles[0];
  const displayed = articles.filter((a) => a._id !== featured?._id && (filter === "all" || a.category === filter));

  /* "Trending" = real per-category volume, not invented view counts. */
  const trending = useMemo(() => {
    const rows = CATEGORIES
      .map((c) => ({ key: c, count: articles.filter((a) => a.category === c).length }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({ ...r, pct: Math.round((r.count / max) * 100) }));
  }, [articles]);

  return (
    <>
      {/* ── Header ─────────────────────────────────────────── */}
      <section className="glass card">
        <div className="spread">
          <div className="center" style={{ minWidth: 0 }}>
            <span className="itile itile--accent itile--lg"><Icon name="news" size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">{t("news.title")}</h2>
              <p className="meta" style={{ marginTop: 3 }}>{t("ui.newsSub")}</p>
            </div>
          </div>
          {canPostNews && (
            <button type="button" className="btn btn--accent btn--sm" onClick={openCreate}>
              <Icon name="plus" size={14} /> {t("news.postArticle")}
            </button>
          )}
        </div>

        <div className="pill-row" style={{ marginTop: 16 }}>
          <button type="button" className={`pill${filter === "all" ? " is-on" : ""}`} onClick={() => setFilter("all")}>{t("common.all")}</button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className={`pill${filter === c ? " is-on" : ""}`} onClick={() => setFilter(c)}>
              <span className="dot-live" style={{ background: metaOf(c).color, width: 7, height: 7 }} />{catLabel(c)}
            </button>
          ))}
        </div>
      </section>

      {loading ? <SkeletonEventGrid count={4} /> : !featured ? (
        <section className="glass card"><div className="empty"><Icon name="news" size={28} /><p>{t("news.noArticles")}</p></div></section>
      ) : (
        <>
          {/* ── Featured + trending ──────────────────────────── */}
          <div className="grid grid-side">
            {(() => {
              const m = metaOf(featured.category);
              return (
                <section className="glass feature-card">
                  <div className="feature-art" style={{ background: `linear-gradient(150deg, ${rgba(m.color, 0.38)}, ${rgba(m.color, 0.1)})` }}>
                    <span style={{ color: m.color }}><Icon name={m.icon} size={54} stroke={1.4} /></span>
                  </div>
                  <div className="feature-body">
                    <span className="tag" style={{ background: rgba(m.color, 0.16), borderColor: "transparent", color: m.color, alignSelf: "flex-start" }}>
                      {t("news.featured")} · {catLabel(featured.category)}
                    </span>
                    <h3 className="h2">{featured.title}</h3>
                    <p className="body clamp3">{featured.excerpt || featured.content}</p>
                    <p className="meta">{featured.author} · {timeAgo(featured.publishedAt || featured.createdAt, lang)}</p>
                    <div className="row" style={{ gap: 8, marginTop: "auto", paddingTop: 8 }}>
                      <button type="button" className="btn btn--accent btn--sm" onClick={() => setReading(featured)}>
                        {t("ui.readMore")}
                        <Icon name="arrow" size={13} stroke={2.3} style={{ transform: isRTL ? "scaleX(-1)" : "none" }} />
                      </button>
                      {isOwnerOf(featured.authorEmail) && (
                        <span className="row" style={{ gap: 6 }}>
                          <button type="button" className="xbtn" onClick={() => openEdit(featured)}><Icon name="edit" size={13} /></button>
                          <button type="button" className="xbtn" onClick={() => setConfirmDel(featured._id)}><Icon name="trash" size={13} /></button>
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              );
            })()}

            <section className="glass card">
              <h3 className="h3" style={{ marginBottom: 14 }}>{t("ui.trending")}</h3>
              {trending.length === 0 ? <p className="meta">{t("ui.none")}</p> : (
                <div className="stack-sm">
                  {trending.map((r, i) => (
                    <div key={r.key}>
                      <div className="spread" style={{ marginBottom: 5 }}>
                        <span className="meta2"><span className="num" style={{ color: "var(--txt3)", marginInlineEnd: 6 }}>{i + 1}</span>{catLabel(r.key)}</span>
                        <span className="meta num">{r.count}</span>
                      </div>
                      <div className="bar-track"><div className="bar-fill" style={{ width: `${r.pct}%`, background: metaOf(r.key).color }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* ── Article grid ─────────────────────────────────── */}
          {displayed.length === 0 ? (
            <section className="glass card"><div className="empty"><Icon name="news" size={26} /><p>{t("news.noCategory")}</p></div></section>
          ) : (
            <div className="grid grid-auto">
              {displayed.map((a) => {
                const m = metaOf(a.category);
                return (
                  <article key={a._id} className="ecard">
                    <div className="ecard-art" style={{ background: `linear-gradient(150deg, ${rgba(m.color, 0.34)}, ${rgba(m.color, 0.08)})` }}>
                      <span style={{ color: m.color }}><Icon name={m.icon} size={24} stroke={1.6} /></span>
                      <span className="tag" style={{ background: rgba(m.color, 0.18), borderColor: "transparent", color: m.color }}>{catLabel(a.category)}</span>
                    </div>
                    <div className="ecard-body">
                      <h4 className="h4 clamp2">{a.title}</h4>
                      <p className="body clamp3" style={{ fontSize: 11.5 }}>{a.excerpt || a.content}</p>
                      <div className="ecard-foot">
                        <span className="meta">{a.author} · {timeAgo(a.publishedAt || a.createdAt, lang)}</span>
                        <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                          {isOwnerOf(a.authorEmail) && (
                            <>
                              <button type="button" className="xbtn" onClick={() => openEdit(a)}><Icon name="edit" size={13} /></button>
                              <button type="button" className="xbtn" onClick={() => setConfirmDel(a._id)}><Icon name="trash" size={13} /></button>
                            </>
                          )}
                          <button type="button" className="xbtn" title={t("ui.readMore")} onClick={() => setReading(a)}>
                            <Icon name="chev" size={13} style={{ transform: isRTL ? "scaleX(-1)" : "none" }} />
                          </button>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* ── Newsletter strip ─────────────────────────────── */}
          <section className="band">
            <div className="spread">
              <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                <h3 className="h3">{t("news.weeklyBriefing")}</h3>
                <p className="body" style={{ marginTop: 5 }}>{t("ui.receiveNews")}</p>
              </div>
              <form className="row" style={{ gap: 8, flex: "0 0 auto" }}
                onSubmit={(e) => { e.preventDefault(); if (email) { setSubbed(true); toast(t("news.subscribed"), "success"); } }}>
                <input className="input" type="email" required value={email} placeholder={t("news.yourEmail")}
                  onChange={(e) => setEmail(e.target.value)} style={{ width: 220 }} />
                <button type="submit" className="btn btn--accent btn--sm" disabled={subbed}>
                  {subbed ? t("news.subscribed") : t("news.subscribe")}
                </button>
              </form>
            </div>
          </section>
        </>
      )}

      {/* ── Reader ─────────────────────────────────────────── */}
      {reading && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setReading(null)}>
          <div className="glass modal modal--wide">
            <div className="modal-head">
              <div style={{ minWidth: 0 }}>
                <span className="tag" style={{ background: rgba(metaOf(reading.category).color, 0.16), borderColor: "transparent", color: metaOf(reading.category).color }}>
                  {catLabel(reading.category)}
                </span>
                <h3 className="h2" style={{ marginTop: 8 }}>{reading.title}</h3>
                <p className="meta" style={{ marginTop: 4 }}>{reading.author} · {timeAgo(reading.publishedAt || reading.createdAt, lang)}</p>
              </div>
              <button type="button" className="xbtn" onClick={() => setReading(null)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>
            <p className="body" style={{ whiteSpace: "pre-line" }}>{reading.content || reading.excerpt}</p>
          </div>
        </div>
      )}

      {/* ── Create / edit modal ─────────────────────────────── */}
      {showModal && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <form className="glass modal" onSubmit={handleSubmit}>
            <div className="modal-head">
              <h3 className="h2">{editItem ? t("news.editArticle") : t("news.postArticle")}</h3>
              <button type="button" className="xbtn" onClick={() => setShowModal(false)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>
            <div className="stack-sm">
              <div className="field">
                <label>{t("news.title2")}</label>
                <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("news.category")}</label>
                <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t("news.summary")}</label>
                <textarea className="textarea" style={{ minHeight: 62 }} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("news.content")}</label>
                <textarea className="textarea" style={{ minHeight: 130 }} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
              </div>
              <label className="center" style={{ gap: 8, cursor: "pointer" }}>
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
                <span className="meta2">{t("news.featured")}</span>
              </label>
            </div>
            <div className="modal-foot">
              <button type="submit" className="btn btn--accent" disabled={submitting}>
                {submitting ? <span className="spinner" /> : t("news.publish")}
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
