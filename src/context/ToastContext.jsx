import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle, XCircle, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle,
  error:   XCircle,
  warning: AlertCircle,
  info:    Info,
};

const COLORS = {
  success: { bg: "rgba(34,197,94,.12)",  border: "rgba(34,197,94,.3)",  color: "#16a34a" },
  error:   { bg: "rgba(239,68,68,.1)",   border: "rgba(239,68,68,.25)", color: "#dc2626" },
  warning: { bg: "rgba(250,204,21,.1)",  border: "rgba(250,204,21,.3)", color: "#a16207" },
  info:    { bg: "rgba(0,229,204,.1)",   border: "rgba(0,229,204,.3)",  color: "#0f766e" },
};

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = "info", duration = 3500) => {
    const id = nextId++;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
  }, []);

  const remove = (id) => setToasts(prev => prev.filter(t => t.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toast-container">
        {toasts.map(t => {
          const Icon = ICONS[t.type] || Info;
          const c    = COLORS[t.type] || COLORS.info;
          return (
            <div key={t.id} className="toast" style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.color }}>
              <Icon size={16} style={{ flexShrink: 0 }} />
              <span className="toast-msg">{t.message}</span>
              <button className="toast-close" onClick={() => remove(t.id)} style={{ color: c.color }}><X size={14} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.toast;
}
