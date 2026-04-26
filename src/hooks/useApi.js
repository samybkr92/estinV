/**
 * useApi — thin wrapper around fetch with automatic error toast
 *
 * Usage:
 *   const { get, post, put, del, loading } = useApi();
 *   const events = await get("/api/events");
 *   const saved  = await post("/api/events", { title: "..." });
 */
import { useCallback, useState } from "react";
import { useToast } from "../context/ToastContext.jsx";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function useApi() {
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const request = useCallback(async (method, path, body, opts = {}) => {
    setLoading(true);
    try {
      const isFormData = body instanceof FormData;
      const headers = isFormData ? {} : { "Content-Type": "application/json" };
      const res  = await fetch(`${BASE}${path}`, {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        ...opts,
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || `Error ${res.status}`;
        if (!opts.silent) toast(msg, "error");
        return null;
      }
      return data;
    } catch (err) {
      if (!opts.silent) toast("Network error. Is the backend running?", "error");
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  return {
    loading,
    get:  (path, opts)       => request("GET",    path, null, opts),
    post: (path, body, opts) => request("POST",   path, body, opts),
    put:  (path, body, opts) => request("PUT",    path, body, opts),
    del:  (path, opts)       => request("DELETE", path, null, opts),
  };
}
