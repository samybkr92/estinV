import { createPortal } from "react-dom";
import { useUi } from "../context/UiContext.jsx";
import Icon from "./Icon.jsx";

export default function ConfirmDialog({
  open, title, message,
  confirmLabel, cancelLabel,
  danger = false, loading = false,
  onConfirm, onCancel,
}) {
  const { t } = useUi();
  if (!open) return null;

  const confirmText = confirmLabel ?? t("common.confirm");
  const cancelText  = cancelLabel  ?? t("common.cancel");

  return createPortal(
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onCancel?.()}>
      <div className="glass modal" style={{ maxWidth: 420, textAlign: "center" }}>
        <div className="itile itile--lg" style={{
          margin: "0 auto 14px",
          background: danger ? "rgba(240,68,68,.14)" : "var(--acsoft)",
          color: danger ? "#F04444" : "var(--accent)",
        }}>
          <Icon name={danger ? "trash" : "info"} size={22} />
        </div>
        <h3 className="h3">{title}</h3>
        {message && <p className="body" style={{ marginTop: 7 }}>{message}</p>}
        <div className="modal-foot" style={{ justifyContent: "center" }}>
          <button type="button" className={`btn ${danger ? "btn--danger" : "btn--accent"}`}
            onClick={onConfirm} disabled={loading}>
            {loading ? <span className="spinner" /> : confirmText}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={loading}>
            {cancelText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
