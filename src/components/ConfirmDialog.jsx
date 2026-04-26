import { AlertTriangle, Trash2 } from "lucide-react";

export default function ConfirmDialog({
  open, title, message,
  confirmLabel = "Confirmer",
  cancelLabel  = "Annuler",
  danger  = false,
  loading = false,
  onConfirm, onCancel,
}) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onCancel?.()}>
      <div className="card confirm-dialog modal-content">
        <div className="confirm-dialog-icon"
          style={{ background: danger?"rgba(239,68,68,.1)":"rgba(99,102,241,.1)" }}>
          {danger
            ? <Trash2 size={26} color="#ef4444"/>
            : <AlertTriangle size={26} color="#6366f1"/>
          }
        </div>
        <h3 className="confirm-dialog-title">{title}</h3>
        {message && <p className="confirm-dialog-msg">{message}</p>}
        <div className="modal-footer" style={{ marginTop:"1.5rem", justifyContent:"center" }}>
          <button
            className="btn-primary"
            style={danger ? { background:"#ef4444", boxShadow:"0 6px 20px rgba(239,68,68,.3)" } : {}}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "..." : confirmLabel}
          </button>
          <button className="btn-chip btn-chip--ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
