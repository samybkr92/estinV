import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUi } from "../context/UiContext.jsx";
import { Search, Calendar, ClipboardCheck, Newspaper, PackageSearch, Clock, X, ArrowRight } from "lucide-react";

const QUICK_LINKS = [
  { label: "Dashboard",       path: "/dashboard",  icon: Calendar },
  { label: "Events",          path: "/events",     icon: Calendar },
  { label: "Attendance",      path: "/attendance", icon: ClipboardCheck },
  { label: "Schedule",        path: "/schedule",   icon: Clock },
  { label: "Lost & Found",    path: "/lost-found", icon: PackageSearch },
  { label: "News",            path: "/news",       icon: Newspaper },
];

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function SearchModal({ onClose }) {
  const [query,    setQuery]    = useState("");
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { t } = useUi();

  // Auto-focus
  useEffect(() => { inputRef.current?.focus(); }, []);

  // Keyboard close
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  // Search across all data
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    setLoading(true);
    const q = query.toLowerCase();

    Promise.allSettled([
      fetch(`${API}/api/events`).then(r => r.json()),
      fetch(`${API}/api/lost-found`).then(r => r.json()),
      fetch(`${API}/api/news`).then(r => r.json()),
    ]).then(([evRes, lfRes, newsRes]) => {
      const items = [];

      if (evRes.status === "fulfilled" && Array.isArray(evRes.value)) {
        evRes.value
          .filter(e => e.title?.toLowerCase().includes(q) || e.location?.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach(e => items.push({ type: "event", icon: Calendar, label: e.title, sub: e.location, path: "/events" }));
      }
      if (lfRes.status === "fulfilled" && Array.isArray(lfRes.value)) {
        lfRes.value
          .filter(i => i.title?.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach(i => items.push({ type: "lostfound", icon: PackageSearch, label: i.title, sub: `${i.type} · ${i.location}`, path: "/lost-found" }));
      }
      if (newsRes.status === "fulfilled" && Array.isArray(newsRes.value)) {
        newsRes.value
          .filter(n => n.title?.toLowerCase().includes(q))
          .slice(0, 2)
          .forEach(n => items.push({ type: "news", icon: Newspaper, label: n.title, sub: n.category, path: "/news" }));
      }

      // Also match quick links
      QUICK_LINKS
        .filter(l => l.label.toLowerCase().includes(q))
        .forEach(l => items.unshift({ type: "page", icon: l.icon, label: l.label, sub: "Page", path: l.path }));

      setResults(items);
    }).finally(() => setLoading(false));
  }, [query]);

  const go = (path) => { navigate(path); onClose(); };

  return (
    <div className="search-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="search-modal">
        <div className="search-modal-input-row">
          <Search size={18} color="var(--color-text-muted)" />
          <input
            ref={inputRef}
            className="search-modal-input"
            placeholder="Search events, lost items, news, pages…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && <button className="search-modal-clear" onClick={() => setQuery("")}><X size={15} /></button>}
          <kbd className="search-kbd">Esc</kbd>
        </div>

        <div className="search-modal-body">
          {query.trim().length < 2 && (
            <div className="search-quick">
              <p className="search-section-label">Quick Navigation</p>
              {QUICK_LINKS.map(l => (
                <button key={l.path} className="search-result-item" onClick={() => go(l.path)}>
                  <div className="search-result-icon"><l.icon size={15} /></div>
                  <span className="search-result-label">{l.label}</span>
                  <ArrowRight size={13} className="search-result-arrow" />
                </button>
              ))}
            </div>
          )}

          {query.trim().length >= 2 && (
            loading
              ? <p className="search-empty">Searching…</p>
              : results.length === 0
                ? <p className="search-empty">No results for "<strong>{query}</strong>"</p>
                : (
                  <div>
                    <p className="search-section-label">{results.length} result{results.length !== 1 ? "s" : ""}</p>
                    {results.map((r, i) => (
                      <button key={i} className="search-result-item" onClick={() => go(r.path)}>
                        <div className={`search-result-icon search-result-icon--${r.type}`}><r.icon size={15} /></div>
                        <div className="search-result-text">
                          <span className="search-result-label">{r.label}</span>
                          <span className="search-result-sub">{r.sub}</span>
                        </div>
                        <ArrowRight size={13} className="search-result-arrow" />
                      </button>
                    ))}
                  </div>
                )
          )}
        </div>
      </div>
    </div>
  );
}
