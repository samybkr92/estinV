import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi, rgba } from "../context/UiContext.jsx";
import { useDebounce } from "../hooks/useDebounce.js";
import { locale } from "../hooks/useNow.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonEventGrid } from "../components/Skeleton.jsx";
import Icon from "../components/Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";

const getPhotoUrl = (path) => {
  if (!path) return null;
  if (path.includes("res.cloudinary.com")) return path.replace(/\.(heic|heif|webp)$/i, ".jpg");
  let cleanPath = path.replace(/^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+):5000\/?/, "/");
  if (cleanPath.startsWith("http") && !cleanPath.includes("res.cloudinary.com")) {
    cleanPath = "/" + cleanPath.split("/").slice(3).join("/");
  }
  if (!cleanPath.startsWith("/")) cleanPath = "/" + cleanPath;
  return `${API}${cleanPath}`;
};

const CATEGORIES = ["all", "electronics", "clothing", "documents", "keys", "bag", "other"];
const CAT_META = {
  electronics: { color: "#4C8DFF", icon: "chip"  },
  clothing:    { color: "#FF7BA8", icon: "shirt" },
  documents:   { color: "#E8B44C", icon: "doc"   },
  keys:        { color: "#4FBF7B", icon: "key"   },
  bag:         { color: "#A9825C", icon: "bag"   },
  other:       { color: "#9B7BFF", icon: "box"   },
};
const metaOf = (c) => CAT_META[c] || CAT_META.other;

const EMPTY_FORM = { type: "lost", title: "", description: "", category: "other", location: "", reporterName: "", contactEmail: "" };

export default function LostFoundPage() {
  const { user, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang } = useUi();

  const [items,      setItems]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [catFilter,  setCatFilter]  = useState("all");
  const [searchRaw,  setSearchRaw]  = useState("");
  const search = useDebounce(searchRaw, 300);
  const [showModal,  setShowModal]  = useState(false);
  const [editItem,   setEditItem]   = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);
  const [preview,    setPreview]    = useState(null);
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, reporterName: user?.name || "", contactEmail: user?.email || "" });

  useEffect(() => {
    setLoading(true);
    const p = new URLSearchParams();
    if (typeFilter !== "all") p.set("type", typeFilter);
    if (catFilter  !== "all") p.set("category", catFilter);
    fetch(`${API}/api/lost-found?${p}`)
      .then((r) => r.json())
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [typeFilter, catFilter]);

  const handleFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ ...EMPTY_FORM, reporterName: user?.name || "", contactEmail: user?.email || "" });
    setFile(null); setPreview(null);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      type: item.type, title: item.title, description: item.description || "",
      category: item.category, location: item.location || "",
      reporterName: item.reporterName || "", contactEmail: item.contactEmail,
    });
    setFile(null); setPreview(item.photoUrl ? getPhotoUrl(item.photoUrl) : null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editItem) {
        const res = await fetch(`${API}/api/lost-found/${editItem._id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, requesterEmail: user?.email, requesterRole: user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setItems((p) => p.map((i) => (i._id === editItem._id ? data : i))); toast(t("profile.saved"), "success"); setShowModal(false); }
        else toast(data.error || "Error", "error");
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));

        let fileToUpload = file;
        if (file && /\.(heic|heif)$/i.test(file.name)) {
          try {
            const blob = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.8 });
            fileToUpload = new File([Array.isArray(blob) ? blob[0] : blob], file.name.replace(/\.(heic|heif)$/i, ".jpg"), { type: "image/jpeg" });
          } catch (err) { console.error("HEIC conversion failed:", err); }
        }
        if (fileToUpload) fd.append("photo", fileToUpload);

        const res = await fetch(`${API}/api/lost-found`, { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok) {
          setItems((p) => [data, ...p]);
          toast(t("lostFound.report"), "success");
          setShowModal(false); setFile(null); setPreview(null);
        } else toast(data.error || "Error", "error");
      }
    } catch { toast(t("login.serverOffline"), "error"); }
    finally { setSubmitting(false); }
  };

  const markResolved = async (id) => {
    try {
      await fetch(`${API}/api/lost-found/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved", resolvedAt: new Date(), requesterEmail: user?.email, requesterRole: user?.role }),
      });
    } catch {}
    setItems((p) => p.filter((i) => i._id !== id));
    toast(t("lostFound.markResolved"), "success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/lost-found/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email || "")}&requesterRole=${user?.role || ""}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json(); toast(d.error || "Not authorized", "error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setItems((p) => p.filter((i) => i._id !== confirmDel));
    toast(t("common.delete"), "info");
    setConfirmDel(null); setDeleting(false);
  };

  const filtered = useMemo(() => items.filter((it) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return `${it.title} ${it.description} ${it.location}`.toLowerCase().includes(q);
  }), [items, search]);

  const lostCount  = items.filter((i) => i.type === "lost").length;
  const foundCount = items.filter((i) => i.type === "found").length;

  /* Real per-category breakdown for the side panel. */
  const byCategory = useMemo(() => {
    const rows = CATEGORIES.filter((c) => c !== "all").map((c) => ({
      key: c, count: items.filter((i) => i.category === c).length,
    }));
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({ ...r, pct: Math.round((r.count / max) * 100) }));
  }, [items]);

  const catLabel = (c) => t(`lostFound.categories.${c}`);
  const when = (dt) => (dt ? new Date(dt).toLocaleDateString(locale(lang), { day: "numeric", month: "short" }) : "");

  return (
    <>
      {/* ── Header ─────────────────────────────────────────── */}
      <section className="glass card">
        <div className="spread">
          <div className="center" style={{ minWidth: 0 }}>
            <span className="itile itile--accent itile--lg"><Icon name="box" size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">{t("lostFound.title")}</h2>
              <p className="meta" style={{ marginTop: 3 }}>{t("ui.lostSub")}</p>
            </div>
          </div>
          <button type="button" className="btn btn--accent btn--sm" onClick={openCreate}>
            <Icon name="plus" size={14} /> {t("lostFound.reportItem")}
          </button>
        </div>

        <div className="row" style={{ marginTop: 16, gap: 8 }}>
          <div className="searchfield">
            <Icon name="search" size={14} stroke={2} />
            <input value={searchRaw} onChange={(e) => setSearchRaw(e.target.value)} placeholder={t("common.search")} />
          </div>
          <div className="pill-row">
            {[["all", t("lostFound.all")], ["lost", t("lostFound.lost")], ["found", t("lostFound.found")]].map(([k, l]) => (
              <button key={k} type="button" className={`pill${typeFilter === k ? " is-on" : ""}`} onClick={() => setTypeFilter(k)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="pill-row" style={{ marginTop: 10 }}>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className={`pill${catFilter === c ? " is-on" : ""}`} onClick={() => setCatFilter(c)}>
              {c !== "all" && <span className="dot-live" style={{ background: metaOf(c).color, width: 7, height: 7 }} />}
              {catLabel(c)}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-side">
        {/* ── Item grid ────────────────────────────────────── */}
        <div className="stack stack--fill">
          {loading ? <SkeletonEventGrid count={4} /> : filtered.length === 0 ? (
            <section className="glass card"><div className="empty"><Icon name="box" size={28} /><p>{t("lostFound.noItems")}</p></div></section>
          ) : (
            <div className="grid grid-auto">
              {filtered.map((it) => {
                const m = metaOf(it.category);
                const isLost = it.type === "lost";
                const photo = it.photoUrl ? getPhotoUrl(it.photoUrl) : null;
                return (
                  <article key={it._id} className="ecard">
                    <div className="ecard-art" style={{
                      height: photo ? 132 : 66, padding: photo ? 0 : "0 16px",
                      background: photo ? "none" : `linear-gradient(150deg, ${rgba(m.color, 0.34)}, ${rgba(m.color, 0.08)})`,
                    }}>
                      {photo ? (
                        <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
                      ) : (
                        <>
                          <span style={{ color: m.color }}><Icon name={m.icon} size={24} stroke={1.6} /></span>
                          <span className={`tag ${isLost ? "tag--red" : "tag--green"}`}>
                            {isLost ? t("lostFound.lost") : t("lostFound.found")}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="ecard-body">
                      {photo && (
                        <span className={`tag ${isLost ? "tag--red" : "tag--green"}`} style={{ alignSelf: "flex-start" }}>
                          {isLost ? t("lostFound.lost") : t("lostFound.found")}
                        </span>
                      )}
                      <h4 className="h4 clamp2">{it.title}</h4>
                      <p className="body clamp2" style={{ fontSize: 11.5 }}>{it.description}</p>
                      <p className="meta">
                        {[catLabel(it.category), it.location, when(it.createdAt)].filter(Boolean).join(" · ")}
                      </p>
                      <div className="ecard-foot">
                        <a className="btn btn--xs btn--ghost" href={`mailto:${it.contactEmail}`}>
                          <Icon name="mail" size={12} /> {t("lostFound.contactReporter")}
                        </a>
                        <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                          {isOwnerOf(it.contactEmail) && (
                            <>
                              <button type="button" className="xbtn" onClick={() => openEdit(it)}><Icon name="edit" size={13} /></button>
                              <button type="button" className="xbtn" onClick={() => setConfirmDel(it._id)}><Icon name="trash" size={13} /></button>
                            </>
                          )}
                          <button type="button" className="btn btn--xs btn--accent" onClick={() => markResolved(it._id)}>
                            <Icon name="check" size={12} /> {t("lostFound.markResolved")}
                          </button>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* ── By category ──────────────────────────────────── */}
        <div className="stack stack--fill">
          <div className="grid grid-2">
            <div className="stat">
              <span className="itile itile--sm" style={{ background: "rgba(240,68,68,.16)", color: "#F04444" }}><Icon name="box" size={15} /></span>
              <span className="stat-val num" style={{ color: "#F04444" }}>{lostCount}</span>
              <span className="stat-lbl">{t("lostFound.statsLost")}</span>
            </div>
            <div className="stat">
              <span className="itile itile--sm" style={{ background: "rgba(34,197,94,.16)", color: "#22C55E" }}><Icon name="check" size={15} /></span>
              <span className="stat-val num" style={{ color: "#22C55E" }}>{foundCount}</span>
              <span className="stat-lbl">{t("lostFound.statsFound")}</span>
            </div>
          </div>

          <section className="glass card">
            <h3 className="h3" style={{ marginBottom: 14 }}>{t("ui.byCategory")}</h3>
            <div className="stack-sm">
              {byCategory.map((r) => (
                <div key={r.key}>
                  <div className="spread" style={{ marginBottom: 5 }}>
                    <span className="meta2">{catLabel(r.key)}</span>
                    <span className="meta num">{r.count}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${r.pct}%`, background: metaOf(r.key).color }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ── Report / edit modal ─────────────────────────────── */}
      {showModal && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <form className="glass modal" onSubmit={handleSubmit}>
            <div className="modal-head">
              <h3 className="h2">{editItem ? t("lostFound.editItem") : t("lostFound.report")}</h3>
              <button type="button" className="xbtn" onClick={() => setShowModal(false)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>

            <div className="stack-sm">
              <div className="pill-row">
                <button type="button" className={`pill${form.type === "lost" ? " is-on" : ""}`} onClick={() => setForm({ ...form, type: "lost" })}>{t("lostFound.iLost")}</button>
                <button type="button" className={`pill${form.type === "found" ? " is-on" : ""}`} onClick={() => setForm({ ...form, type: "found" })}>{t("lostFound.iFound")}</button>
              </div>

              <div className="field">
                <label>{t("news.title2")}</label>
                <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>{t("lostFound.category")}</label>
                  <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.filter((c) => c !== "all").map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>{t("lostFound.location")}</label>
                  <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t("lostFound.yourName")}</label>
                  <input className="input" required value={form.reporterName} onChange={(e) => setForm({ ...form, reporterName: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t("lostFound.contactEmail")}</label>
                  <input className="input" type="email" required value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label>{t("lostFound.description")}</label>
                <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              {!editItem && (
                <div className="field">
                  <label>{t("lostFound.photo")} {t("lostFound.optional")}</label>
                  <input ref={fileRef} type="file" accept="image/*,.heic,.heif" hidden onChange={handleFile} />
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()}>
                    <Icon name="up" size={14} /> {t("lostFound.photo")}
                  </button>
                  {preview && (
                    <img src={preview} alt="" style={{ marginTop: 10, width: "100%", maxHeight: 190, objectFit: "cover", borderRadius: 18, border: "1px solid var(--brd)" }} />
                  )}
                </div>
              )}
            </div>

            <div className="modal-foot">
              <button type="submit" className="btn btn--accent" disabled={submitting}>
                {submitting ? <span className="spinner" /> : t("lostFound.submit")}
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
