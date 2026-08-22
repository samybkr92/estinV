import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useUi } from "../context/UiContext.jsx";
import Icon from "./Icon.jsx";

const API = import.meta.env.VITE_API_URL || "";

export default function SearchModal({ onClose }) {
  const [query,   setQuery]   = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { t, isRTL } = useUi();

  const PAGES = [
    { label: t("nav.dashboard"), path: "/dashboard",  icon: "dash"  },
    { label: t("nav.events"),    path: "/events",     icon: "cal"   },
    { label: t("nav.schedule"),  path: "/schedule",   icon: "clock" },
    { label: t("nav.attendance"),path: "/attendance", icon: "clip"  },
    { label: t("nav.lostFound"), path: "/lost-found", icon: "box"   },
    { label: t("nav.news"),      path: "/news",       icon: "news"  },
    { label: t("nav.about"),     path: "/about",      icon: "info"  },
    { label: t("nav.profile"),   path: "/profile",    icon: "user"  },
  ];

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) { setResults([]); return; }
    setLoading(true);
    const j = (p) => fetch(`${API}${p}`).then((r) => r.json()).catch(() => null);

    let alive = true;
    Promise.allSettled([j("/api/events"), j("/api/lost-found"), j("/api/news"), j("/api/schedule")])
      .then(([ev, lf, nw, sc]) => {
        if (!alive) return;
        const items = [];
        const arr = (x) => (x.status === "fulfilled" && Array.isArray(x.value) ? x.value : []);

        PAGES.filter((p) => p.label.toLowerCase().includes(q))
          .forEach((p) => items.push({ icon: p.icon, label: p.label, sub: "Page", path: p.path }));

        arr(ev).filter((e) => `${e.title} ${e.location}`.toLowerCase().includes(q)).slice(0, 4)
          .forEach((e) => items.push({ icon: "cal", label: e.title, sub: e.location, path: "/events" }));
        arr(lf).filter((i) => `${i.title} ${i.description} ${i.location}`.toLowerCase().includes(q)).slice(0, 4)
          .forEach((i) => items.push({ icon: "box", label: i.title, sub: `${i.type} · ${i.location || ""}`, path: "/lost-found" }));
        arr(nw).filter((n) => `${n.title} ${n.summary}`.toLowerCase().includes(q)).slice(0, 3)
          .forEach((n) => items.push({ icon: "news", label: n.title, sub: n.category, path: "/news" }));
        arr(sc).filter((s) => `${s.course} ${s.room} ${s.professor}`.toLowerCase().includes(q)).slice(0, 4)
          .forEach((s) => items.push({ icon: "clock", label: s.course, sub: `${s.room} · ${s.professor}`, path: "/schedule" }));

        setResults(items);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (path) => { navigate(path); onClose(); };
  const list = query.trim().length < 2 ? PAGES.map((p) => ({ ...p, sub: "Page" })) : results;

  return createPortal(
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="glass modal" style={{ padding: 0, overflow: "hidden" }}>
        <div className="center" style={{ padding: "16px 20px", borderBottom: "1px solid var(--brd)" }}>
          <Icon name="search" size={17} stroke={2} style={{ color: "var(--txt3)" }} />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t("ui.searchHint")}
            style={{ flex: 1, minWidth: 0, border: 0, background: "none", outline: "none", fontSize: 14, fontWeight: 600, color: "var(--txt)" }} />
          {query && (
            <button type="button" className="xbtn" onClick={() => setQuery("")}
              style={{ width: 26, height: 26, borderRadius: 9 }}>
              <Icon name="x" size={12} stroke={2.2} />
            </button>
          )}
          <span className="kbd">Esc</span>
        </div>

        <div style={{ padding: 12, maxHeight: "60vh", overflowY: "auto" }}>
          <p className="micro" style={{ padding: "4px 8px 8px" }}>
            {query.trim().length < 2 ? t("common.viewAll") : `${results.length}`}
          </p>
          {loading && <p className="meta" style={{ padding: "10px 8px" }}>{t("common.loading")}</p>}
          {!loading && list.length === 0 && (
            <p className="meta" style={{ padding: "10px 8px" }}>{t("events.noResults")} “{query}”</p>
          )}
          <div className="stack-sm">
            {list.map((r, i) => (
              <button key={`${r.path}-${i}`} type="button" className="lrow lrow--btn" onClick={() => go(r.path)}>
                <span className="itile itile--sm"><Icon name={r.icon} size={15} /></span>
                <span className="lrow-main">
                  <span className="lrow-title" style={{ display: "block" }}>{r.label}</span>
                  {r.sub && <span className="lrow-meta" style={{ display: "block" }}>{r.sub}</span>}
                </span>
                <Icon name="chev" size={14} style={{ color: "var(--txt3)", transform: isRTL ? "scaleX(-1)" : "none" }} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
