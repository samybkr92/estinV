import { useUi, ACCENT_COLORS, onText, rgba } from "../context/UiContext.jsx";
import Icon from "./Icon.jsx";

const MODES = [
  { key: "light", icon: "sun"   },
  { key: "dark",  icon: "moon"  },
  { key: "grey",  icon: "cloud" },
];

const LANGS = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English"  },
  { code: "ar", label: "العربية"  },
];

/** 3-way Light / Dark / Grey segmented switch. */
export function ModeSwitch({ compact = false }) {
  const { theme, setTheme, t } = useUi();
  return (
    <div className="seg" style={compact ? { borderRadius: 14, padding: 3 } : undefined}>
      {MODES.map((m) => (
        <button key={m.key} type="button" title={t(`themes.${m.key}`)}
          className={`seg-btn${theme === m.key ? " is-on" : ""}`}
          style={compact ? { width: 28, height: 26, borderRadius: 9, minWidth: 28, padding: 0 } : undefined}
          onClick={() => setTheme(m.key)}>
          <Icon name={m.icon} size={13} stroke={1.9} />
        </button>
      ))}
    </div>
  );
}

/** FR / EN / AR pills. */
export function LangSwitch({ compact = false }) {
  const { lang, setLang } = useUi();
  return (
    <div className="seg" style={compact ? { borderRadius: 14, padding: 3 } : undefined}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" title={l.label}
          className={`seg-btn${lang === l.code ? " is-on" : ""}`}
          style={{ padding: compact ? "6px 9px" : "7px 10px", minWidth: 0 }}
          onClick={() => setLang(l.code)}>
          {l.code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/** The round accent swatch button that opens the popover. */
export function AccentButton({ onClick, compact = false }) {
  const { t } = useUi();
  return (
    <button type="button" className="iconbtn" title={t("ui.color")} onClick={onClick}
      style={compact ? { width: 32, height: 32, borderRadius: 12 } : undefined}>
      <span className="swatch" style={compact ? { width: 14, height: 14 } : undefined} />
    </button>
  );
}

/** The 10-swatch row — one horizontal line, checkmark on the active accent. */
export function AccentRow() {
  const { accent, setAccent, lang } = useUi();
  return (
    <div className="accentbox-row">
      {Object.entries(ACCENT_COLORS).map(([key, a]) => {
        const on = accent === key;
        const name = lang === "fr" ? a.fr : lang === "ar" ? a.ar : a.name;
        return (
          <button key={key} type="button" title={name}
            className={`swatch-btn${on ? " is-on" : ""}`}
            style={{ borderColor: on ? a.hex : "var(--brd)", background: on ? rgba(a.hex, 0.16) : "var(--chip)" }}
            onClick={() => setAccent(key)}>
            <span className="chipc" style={{ background: a.hex, boxShadow: `inset 0 1px 0 rgba(255,255,255,.4), 0 2px 6px ${rgba(a.hex, 0.45)}` }}>
              {on && <Icon name="check" size={11} stroke={3.4} style={{ color: onText(a.hex) }} />}
            </span>
            <span className="nm">{name}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Full accent panel: title, current accent name, close button, swatch row.
 * variant="inline" sits inside the wide app header and keeps the swatches on
 * one row; variant="sheet" is the centred overlay used on narrow pages, where
 * the swatches wrap so all ten stay reachable.
 */
export function AccentPanel({ onClose, variant = "inline" }) {
  const { t, accentName } = useUi();
  return (
    <div className={`accentbox${variant === "sheet" ? " accentbox--sheet" : ""}`}>
      <div className="accentbox-head">
        <span className="accentbox-mark"><Icon name="palette" size={13} stroke={1.9} /></span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "-.2px" }}>{t("ui.color")}</div>
          <div className="meta" style={{ marginTop: 1, fontSize: 10 }}>{accentName}</div>
        </div>
        {onClose && (
          <button type="button" className="xbtn" title={t("ui.close")} onClick={onClose}
            style={{ width: 26, height: 26, borderRadius: 10 }}>
            <Icon name="x" size={12} stroke={2.2} />
          </button>
        )}
      </div>
      <AccentRow />
    </div>
  );
}
