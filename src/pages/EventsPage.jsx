import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useUi, rgba } from "../context/UiContext.jsx";
import { useDebounce } from "../hooks/useDebounce.js";
import { locale } from "../hooks/useNow.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { SkeletonEventGrid } from "../components/Skeleton.jsx";
import Icon from "../components/Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";
const KINDS = ["all", "workshop", "conference", "sports", "cultural", "academic", "club", "announcement"];

const KIND_META = {
  workshop:     { color: "#4C8DFF", icon: "chip"  },
  conference:   { color: "#9B7BFF", icon: "mic"   },
  sports:       { color: "#4FBF7B", icon: "ball"  },
  cultural:     { color: "#FF7BA8", icon: "spark" },
  academic:     { color: "#FF9451", icon: "book"  },
  club:         { color: "#34E0D2", icon: "users" },
  announcement: { color: "#E8B44C", icon: "flag"  },
};
const metaOf = (k) => KIND_META[k] || { color: "var(--accent)", icon: "cal" };

const EMPTY_FORM = { title: "", kind: "club", datetime: "", location: "", description: "" };

export default function EventsPage() {
  const { user, canCreateEvent, isOwnerOf } = useAuth();
  const toast = useToast();
  const { t, lang, isRTL } = useUi();

  const [events,     setEvents]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState("all");
  const [searchRaw,  setSearchRaw]  = useState("");
  const search = useDebounce(searchRaw, 300);
  const [showModal,  setShowModal]  = useState(false);
  const [editEvent,  setEditEvent]  = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting,   setDeleting]   = useState(false);
  const [registered, setRegistered] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("estin_registered") || "[]")); }
    catch { return new Set(); }
  });
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    fetch(`${API}/api/events`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const cutoff = Date.now() - 24 * 3600000;
          setEvents(data.filter((ev) => new Date(ev.datetime).getTime() > cutoff));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { localStorage.setItem("estin_registered", JSON.stringify([...registered])); }, [registered]);
  useEffect(() => { fetch(`${API}/api/events/cleanup/past`, { method: "DELETE" }).catch(() => {}); }, []);

  const openCreate = () => { setEditEvent(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (ev) => {
    setEditEvent(ev);
    const dt = ev.datetime ? new Date(ev.datetime).toISOString().slice(0, 16) : "";
    setForm({ title: ev.title, kind: ev.kind, datetime: dt, location: ev.location, description: ev.description || "" });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      if (editEvent) {
        const res = await fetch(`${API}/api/events/${editEvent._id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, requesterEmail: user?.email, requesterRole: user?.role }),
        });
        const data = await res.json();
        if (res.ok) { setEvents((p) => p.map((ev) => (ev._id === editEvent._id ? data : ev))); toast(t("profile.saved"), "success"); setShowModal(false); }
        else toast(data.error || "Error", "error");
      } else {
        const res = await fetch(`${API}/api/events`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, ownerEmail: user?.email, ownerName: user?.name }),
        });
        const data = await res.json();
        if (res.ok) {
          const cutoff = Date.now() - 24 * 3600000;
          if (new Date(data.datetime).getTime() > cutoff) setEvents((p) => [data, ...p]);
          toast(t("events.createEvent"), "success");
          setShowModal(false); setForm(EMPTY_FORM);
        } else toast(data.error || "Error", "error");
      }
    } catch { toast(t("login.serverOffline"), "error"); }
    finally { setSubmitting(false); }
  };

  const handleRegister = async (id) => {
    if (registered.has(id)) return;
    try {
      await fetch(`${API}/api/events/${id}/register`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email, name: user?.name }),
      });
    } catch {}
    setRegistered((p) => new Set([...p, id]));
    setEvents((p) => p.map((ev) => (ev._id === id ? { ...ev, registrations: [...(ev.registrations || []), { email: user?.email }] } : ev)));
    toast(t("events.registered"), "success");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/events/${confirmDel}?requesterEmail=${encodeURIComponent(user?.email || "")}&requesterRole=${user?.role || ""}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json(); toast(d.error || "Not authorized", "error"); setDeleting(false); setConfirmDel(null); return; }
    } catch {}
    setEvents((p) => p.filter((ev) => ev._id !== confirmDel));
    toast(t("common.delete"), "info");
    setConfirmDel(null); setDeleting(false);
  };

  const displayed = useMemo(() => {
    let list = filter === "all" ? events : events.filter((ev) => ev.kind === filter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((ev) => `${ev.title} ${ev.location} ${ev.description}`.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
  }, [events, filter, search]);

  const featured = displayed[0];
  const rest = displayed.slice(1);
  const weekEnd = Date.now() + 7 * 86400000;
  const thisWeek = events
    .filter((e) => { const ts = new Date(e.datetime).getTime(); return ts >= Date.now() && ts <= weekEnd; })
    .sort((a, b) => new Date(a.datetime) - new Date(b.datetime))
    .slice(0, 5);

  const when = (dt) => new Date(dt).toLocaleString(locale(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const kindLabel = (k) => t(`lostFound.categories.${k}`) !== `lostFound.categories.${k}` ? t(`lostFound.categories.${k}`) : k;

  return (
    <>
      {/* ── Header ─────────────────────────────────────────── */}
      <section className="glass card">
        <div className="spread">
          <div className="center" style={{ minWidth: 0 }}>
            <span className="itile itile--accent itile--lg"><Icon name="cal" size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">{t("events.title")}</h2>
              <p className="meta" style={{ marginTop: 3 }}>{t("ui.eventsSub")}</p>
            </div>
          </div>
          <div className="row" style={{ gap: 8, flex: "1 1 260px", justifyContent: "flex-end" }}>
            <div className="searchfield">
              <Icon name="search" size={14} stroke={2} />
              <input value={searchRaw} onChange={(e) => setSearchRaw(e.target.value)} placeholder={t("common.search")} />
            </div>
            {canCreateEvent && (
              <button type="button" className="btn btn--accent btn--sm" onClick={openCreate}>
                <Icon name="plus" size={14} /> {t("events.createEvent")}
              </button>
            )}
          </div>
        </div>

        <div className="pill-row" style={{ marginTop: 16 }}>
          {KINDS.map((k) => (
            <button key={k} type="button" className={`pill${filter === k ? " is-on" : ""}`} onClick={() => setFilter(k)}>
              {k !== "all" && <span className="dot-live" style={{ background: metaOf(k).color, width: 7, height: 7 }} />}
              {k === "all" ? t("common.all") : kindLabel(k)}
            </button>
          ))}
        </div>
      </section>

      {loading ? <SkeletonEventGrid count={6} /> : displayed.length === 0 ? (
        <section className="glass card">
          <div className="empty"><Icon name="cal" size={28} /><p>{search ? `${t("events.noResults")} “${search}”` : t("events.noEvents")}</p></div>
        </section>
      ) : (
        <>
          {/* ── Featured + this week ─────────────────────────── */}
          <div className="grid grid-side">
            {featured && (() => {
              const m = metaOf(featured.kind);
              const isReg = registered.has(featured._id);
              return (
                <section className="glass feature-card">
                  <div className="feature-art" style={{ background: `linear-gradient(150deg, ${rgba(m.color, 0.38)}, ${rgba(m.color, 0.1)})` }}>
                    <span style={{ color: m.color }}><Icon name={m.icon} size={56} stroke={1.4} /></span>
                  </div>
                  <div className="feature-body">
                    <span className="tag" style={{ background: rgba(m.color, 0.16), borderColor: "transparent", color: m.color, alignSelf: "flex-start" }}>
                      {t("news.featured")} · {kindLabel(featured.kind)}
                    </span>
                    <h3 className="h2">{featured.title}</h3>
                    <p className="body clamp3">{featured.description}</p>
                    <p className="meta num">{featured.location} · {when(featured.datetime)}</p>
                    <div className="row" style={{ gap: 8, marginTop: "auto", paddingTop: 8 }}>
                      <button type="button" className={`btn btn--sm ${isReg ? "btn--ghost" : "btn--accent"}`}
                        onClick={() => handleRegister(featured._id)} disabled={isReg}>
                        {isReg ? t("events.registered") : t("events.register")}
                      </button>
                      <span className="meta num" style={{ alignSelf: "center" }}>
                        {(featured.registrations || []).length} {t("admin.registered")}
                      </span>
                      {isOwnerOf(featured.ownerEmail) && (
                        <span className="row" style={{ gap: 6, marginInlineStart: "auto" }}>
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
              <div className="card-head card-head--tight">
                <h3 className="h3">{t("ui.thisWeek")}</h3>
                <span className="micro num">{thisWeek.length}</span>
              </div>
              {thisWeek.length === 0 ? (
                <p className="meta" style={{ padding: "6px 2px" }}>{t("ui.none")}</p>
              ) : (
                <ul className="stack-sm">
                  {thisWeek.map((e) => {
                    const m = metaOf(e.kind);
                    return (
                      <li key={e._id} className="lrow" style={{ padding: "10px 12px" }}>
                        <span className="lrow-bar" style={{ background: m.color }} />
                        <span className="lrow-main">
                          <span className="lrow-title">{e.title}</span>
                          <span className="lrow-meta num">{when(e.datetime)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* ── Card grid ────────────────────────────────────── */}
          {rest.length > 0 && (
            <div className="grid grid-auto">
              {rest.map((ev) => {
                const m = metaOf(ev.kind);
                const isReg = registered.has(ev._id);
                return (
                  <article key={ev._id} className="ecard">
                    <div className="ecard-art" style={{ background: `linear-gradient(150deg, ${rgba(m.color, 0.34)}, ${rgba(m.color, 0.08)})` }}>
                      <span style={{ color: m.color }}><Icon name={m.icon} size={24} stroke={1.6} /></span>
                      <span className="tag" style={{ background: rgba(m.color, 0.18), borderColor: "transparent", color: m.color }}>
                        {kindLabel(ev.kind)}
                      </span>
                    </div>
                    <div className="ecard-body">
                      <h4 className="h4 clamp2">{ev.title}</h4>
                      <p className="body clamp2" style={{ fontSize: 11.5 }}>{ev.description}</p>
                      <p className="meta num">{ev.location} · {when(ev.datetime)}</p>
                      <div className="ecard-foot">
                        <span className="meta num">{(ev.registrations || []).length} {t("admin.registered")}</span>
                        <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                          {isOwnerOf(ev.ownerEmail) && (
                            <>
                              <button type="button" className="xbtn" onClick={() => openEdit(ev)}><Icon name="edit" size={13} /></button>
                              <button type="button" className="xbtn" onClick={() => setConfirmDel(ev._id)}><Icon name="trash" size={13} /></button>
                            </>
                          )}
                          <button type="button" className={`btn btn--xs ${isReg ? "btn--ghost" : "btn--accent"}`}
                            onClick={() => handleRegister(ev._id)} disabled={isReg}>
                            {isReg ? t("events.registered") : t("events.register")}
                          </button>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── Create / edit modal ─────────────────────────────── */}
      {showModal && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <form className="glass modal" onSubmit={handleSubmit}>
            <div className="modal-head">
              <h3 className="h2">{editEvent ? t("events.editEvent") : t("events.createEvent")}</h3>
              <button type="button" className="xbtn" onClick={() => setShowModal(false)}><Icon name="x" size={14} stroke={2.2} /></button>
            </div>
            <div className="stack-sm">
              <div className="field">
                <label>{t("news.title2")}</label>
                <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>{t("admin.kind")}</label>
                  <select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                    {KINDS.filter((k) => k !== "all").map((k) => <option key={k} value={k}>{kindLabel(k)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>{t("admin.date")}</label>
                  <input className="input num" type="datetime-local" required value={form.datetime}
                    onChange={(e) => setForm({ ...form, datetime: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label>{t("admin.location")}</label>
                <input className="input" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="field">
                <label>{t("lostFound.description")}</label>
                <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-foot">
              <button type="submit" className="btn btn--accent" disabled={submitting}>
                {submitting ? <span className="spinner" /> : t("common.save")}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setShowModal(false)}>{t("common.cancel")}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)} danger loading={deleting}
        title={t("events.deleteConfirm")} message={t("events.deleteMsg")}
        confirmLabel={t("common.delete")}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </>
  );
}
