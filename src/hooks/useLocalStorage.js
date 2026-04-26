import { useState, useCallback } from "react";

/**
 * useLocalStorage — state synced to localStorage
 *
 * const [value, setValue, removeValue] = useLocalStorage("key", defaultValue);
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value) => {
    try {
      const val = value instanceof Function ? value(storedValue) : value;
      setStoredValue(val);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, JSON.stringify(val));
      }
    } catch (err) {
      console.error("useLocalStorage setValue error:", err);
    }
  }, [key, storedValue]);

  const removeValue = useCallback(() => {
    try {
      setStoredValue(initialValue);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(key);
      }
    } catch {}
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue];
}
