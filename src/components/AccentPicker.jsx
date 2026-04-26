import { useState, useRef, useEffect } from "react";
import { Palette } from "lucide-react";
import { useUi } from "../context/UiContext.jsx";

export default function AccentPicker() {
  const { accent, setAccent, ACCENT_COLORS, t } = useUi();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const currentHex = ACCENT_COLORS[accent]?.hex || "#00e5cc";

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        className="topbar-icon-btn"
        onClick={() => setOpen(o => !o)}
        title={t("themes.color")}
        style={{ borderColor: currentHex }}
      >
        <Palette size={15} style={{ color: currentHex }} />
      </button>

      {open && (
        <div className="accent-picker-dropdown">
          <p className="accent-picker-label">{t("themes.color")}</p>
          <div className="accent-picker-grid">
            {Object.entries(ACCENT_COLORS).map(([key, val]) => (
              <button
                key={key}
                className={`accent-swatch${accent === key ? " accent-swatch--active" : ""}`}
                style={{ background: val.hex }}
                title={val.name}
                onClick={() => { setAccent(key); setOpen(false); }}
              >
                {accent === key && <span className="accent-swatch-check">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
