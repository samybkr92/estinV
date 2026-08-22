import { useEffect, useState } from "react";

/**
 * useNow — a live clock. Re-renders every `interval` ms (1s by default) so
 * countdowns, the analog clock and the schedule "now" line stay real.
 */
export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

export const pad = (n) => (n < 10 ? "0" : "") + n;

/** Locale helper used across screens. */
export function locale(lang) {
  return lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
}

/** "Mardi 18 août 2026" */
export function longDate(ts, lang) {
  return new Date(ts).toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** minutes since midnight for a "HH:MM" string */
export function toMin(hhmm) {
  if (!hhmm || typeof hhmm !== "string") return 0;
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
