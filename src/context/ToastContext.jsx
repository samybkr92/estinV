import { createContext, useCallback, useContext, useState } from "react";
import Icon from "../components/Icon.jsx";

const ToastContext = createContext(null);

const ICONS = { success: "check", error: "x", warning: "info", info: "info" };
let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = "info", duration = 3500) => {
    const id = nextId++;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), duration);
  }, []);

  const remove = (id) => setToasts((prev) => prev.filter((x) => x.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toast-wrap">
        {toasts.map((x) => (
          <div key={x.id} className={`toast toast--${x.type}`}>
            <Icon name={ICONS[x.type] || "info"} size={15} stroke={2.2} />
            <span style={{ flex: 1, minWidth: 0 }}>{x.message}</span>
            <button type="button" className="xbtn" onClick={() => remove(x.id)}
              style={{ width: 22, height: 22, borderRadius: 8, background: "transparent", border: 0, color: "inherit" }}>
              <Icon name="x" size={12} stroke={2.4} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.toast;
}
