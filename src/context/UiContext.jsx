import { createContext, useContext, useLayoutEffect, useEffect, useState } from "react";

const UiContext  = createContext(null);
const THEME_KEY  = "estin_ui_theme";
const LANG_KEY   = "estin_ui_lang";
const ACCENT_KEY = "estin_ui_accent";

// ── 10 accent colours ─────────────────────────────────────────────────────
export const ACCENT_COLORS = {
  teal:       { name:"Sarcelle",      hex:"#00e5cc", dark:"#00e5cc", shadow:"rgba(0,229,204,.3)"    },
  skyblue:    { name:"Bleu ciel",     hex:"#1f6b8b", dark:"#1d576f", shadow:"rgb(19, 58, 75)"   },
  green:      { name:"Vert",          hex:"#22c55e", dark:"#22c55e", shadow:"rgba(34,197,94,.3)"    },
  darkgreen:  { name:"Vert foncé",    hex:"#0a3c1d", dark:"#0c3a1e", shadow:"rgba(21,128,61,.3)"    },
  purple:     { name:"Violet",        hex:"#441c69", dark:"#442265", shadow:"rgba(168,85,247,.3)"   },
  orange:     { name:"Orange",        hex:"#df630a", dark:"#dc6c11", shadow:"rgba(249,115,22,.3)"   },
  pink:       { name:"Rose",          hex:"#a42d68", dark:"#a32767", shadow:"rgba(236,72,153,.3)"   },
  red:        { name:"Rouge",         hex:"#ff3131", dark:"#ff2323", shadow:"rgba(239,68,68,.3)"    },
  yellow:     { name:"Jaune",         hex:"#f5ce0b", dark:"#fad106", shadow:"rgba(202,138,4,.3)"    },
  brown:      { name:"Marron",        hex:"#4d2d23", dark:"#492e24", shadow:"rgba(65, 29, 17, 0.77)"    },
};

// ── Full translations EN / FR ─────────────────────────────────────────────
const T = {
  en: {
    nav:{ events:"Events", professors:"Professors", news:"News", about:"About", login:"Log in", dashboard:"Dashboard", backToSite:"Back to site", mainMenu:"Main Menu", lostFound:"Lost & Found", schedule:"Schedule", profile:"Profile", admin:"Admin Panel", attendance:"Attendance" },
    layout:{ searchPlaceholder:"Search events, schedules, news…", topbarWelcome:"Hello, {name}", topbarSubtitle:"ESTIN Campus Platform" },
    dashboard:{ greeting_morning:"Good morning", greeting_afternoon:"Good afternoon", greeting_evening:"Good evening", todaySchedule:"Today's Schedule", upcomingEvents:"Upcoming Events", facultyStatus:"Faculty Status", noClasses:"No classes today.", noEvents:"No upcoming events.", noAttendance:"No attendance records yet.", lostFoundBanner:"Lost something on campus?", lostFoundBannerSub:"Browse found items or report a loss.", goToLostFound:"Lost & Found", liveLabel:"Live" },
    events:{ title:"Campus Calendar", noEvents:"No events yet. Check back soon.", noResults:"No results for", createEvent:"New Event", register:"Register", registered:"✓ Registered", deleteConfirm:"Delete this event?", deleteMsg:"This will permanently remove the event.", editEvent:"Edit Event" },
    attendance:{ title:"Professor Attendance", addRecord:"Add Record", updateStatus:"Update Status", noRecords:"No attendance records for this date.", present:"Present", delayed:"Delayed", cancelled:"Cancelled", editRecord:"Edit" },
    lostFound:{ title:"Lost & Found", reportItem:"Report Item", noItems:"No items match your filters.", markResolved:"Mark Resolved", editItem:"Edit", contactReporter:"Contact" },
    news:{ title:"Campus News", postArticle:"Post Article", noArticles:"No articles yet.", trending:"Trending", subscribe:"Subscribe", weeklyBriefing:"Weekly Briefing", editArticle:"Edit" },
    schedule:{ title:"Weekly Schedule", addSession:"Add Session", noSlots:"No sessions found.", cancelSession:"Cancel Session", restoreSession:"Restore", editSession:"Edit Session" },
    profile:{ title:"My Profile", editProfile:"Edit Profile", save:"Save Changes", saving:"Saving…", saved:"Profile saved!", permissions:"Your Permissions", account:"Account" },
    about:{ title:"About ESTIN" },
    roles:{ student:"Student", professor:"Professor", club_member:"Club Member", administration:"Administration", admin:"Admin" },
    common:{ cancel:"Cancel", delete:"Delete", edit:"Edit", save:"Save", loading:"Loading…", confirm:"Confirm", back:"← Back", all:"All", week:"Week", list:"List", search:"Search…" },
    themes:{ light:"Light", dark:"Dark", grey:"Grey", color:"Interface Color" },
  },
  fr: {
    nav:{ events:"Événements", professors:"Professeurs", news:"Actualités", about:"À propos", login:"Connexion", dashboard:"Tableau de bord", backToSite:"Retour au site", mainMenu:"Menu principal", lostFound:"Objets perdus", schedule:"Emploi du temps", profile:"Mon profil", admin:"Administration système", attendance:"Présences" },
    layout:{ searchPlaceholder:"Rechercher événements, cours, actualités…", topbarWelcome:"Bonjour, {name}", topbarSubtitle:"Plateforme Campus ESTIN" },
    dashboard:{ greeting_morning:"Bonjour", greeting_afternoon:"Bon après-midi", greeting_evening:"Bonsoir", todaySchedule:"Emploi du temps du jour", upcomingEvents:"Événements à venir", facultyStatus:"Présence des enseignants", noClasses:"Aucun cours prévu aujourd'hui.", noEvents:"Aucun événement à venir.", noAttendance:"Aucune présence enregistrée aujourd'hui.", lostFoundBanner:"Vous avez perdu quelque chose sur le campus ?", lostFoundBannerSub:"Consultez les objets trouvés ou signalez une perte.", goToLostFound:"Objets perdus", liveLabel:"En direct" },
    events:{ title:"Calendrier du campus", noEvents:"Aucun événement pour le moment.", noResults:"Aucun résultat pour", createEvent:"Nouvel événement", register:"S'inscrire", registered:"✓ Inscrit(e)", deleteConfirm:"Supprimer cet événement ?", deleteMsg:"Cette action est irréversible.", editEvent:"Modifier l'événement" },
    attendance:{ title:"Présences des professeurs", addRecord:"Ajouter un enregistrement", updateStatus:"Mettre à jour le statut", noRecords:"Aucune présence pour cette date.", present:"Présent", delayed:"En retard", cancelled:"Annulé", editRecord:"Modifier" },
    lostFound:{ title:"Objets perdus & trouvés", reportItem:"Signaler un objet", noItems:"Aucun objet correspondant.", markResolved:"Marquer comme résolu", editItem:"Modifier", contactReporter:"Contacter" },
    news:{ title:"Actualités du campus", postArticle:"Publier un article", noArticles:"Aucun article pour le moment.", trending:"Tendances", subscribe:"S'abonner", weeklyBriefing:"Bulletin hebdomadaire", editArticle:"Modifier l'article" },
    schedule:{ title:"Emploi du temps", addSession:"Ajouter une séance", noSlots:"Aucune séance trouvée.", cancelSession:"Annuler la séance", restoreSession:"Rétablir", editSession:"Modifier la séance" },
    profile:{ title:"Mon profil", editProfile:"Modifier le profil", save:"Enregistrer", saving:"Enregistrement…", saved:"Profil enregistré !", permissions:"Mes permissions", account:"Compte" },
    about:{ title:"À propos d'ESTIN" },
    roles:{ student:"Étudiant(e)", professor:"Professeur(e)", club_member:"Membre de club", administration:"Administration", admin:"Admin" },
    common:{ cancel:"Annuler", delete:"Supprimer", edit:"Modifier", save:"Enregistrer", loading:"Chargement…", confirm:"Confirmer", back:"← Retour", all:"Tous", week:"Semaine", list:"Liste", search:"Rechercher…" },
    themes:{ light:"Clair", dark:"Sombre", grey:"Gris", color:"Couleur d'interface" },
  },
};

function getStored(key, fallback, valid) {
  if (typeof window === "undefined") return fallback;
  const v = window.localStorage.getItem(key);
  return valid.includes(v) ? v : fallback;
}

// Apply CSS accent vars synchronously (called in useLayoutEffect)
function applyAccentVars(accentKey, theme) {
  const a    = ACCENT_COLORS[accentKey] || ACCENT_COLORS.teal;
  const hex  = theme === "dark" ? (a.dark || a.hex) : a.hex;
  const root = document.documentElement;
  root.style.setProperty("--primary",        hex);
  root.style.setProperty("--primary-shadow", a.shadow);
  root.style.setProperty("--primary-soft",   hex + "1a");  // 10% opacity
  root.style.setProperty("--sidebar-active", hex + "22");  // sidebar highlight = accent colour
}

export function UiProvider({ children }) {
  const [theme,  setThemeState]  = useState(() => getStored(THEME_KEY,  "light", ["light","dark","grey"]));
  const [lang,   setLangState]   = useState(() => getStored(LANG_KEY,   "fr",    ["en","fr"]));
  const [accent, setAccentState] = useState(() => getStored(ACCENT_KEY, "teal",  Object.keys(ACCENT_COLORS)));

  // Apply theme class/attr synchronously before paint (useLayoutEffect)
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.remove("dark","grey");
    html.removeAttribute("data-theme");
    if (theme === "dark") { html.classList.add("dark"); html.setAttribute("data-theme","dark"); }
    else if (theme === "grey") { html.classList.add("grey"); html.setAttribute("data-theme","grey"); }
    else { html.setAttribute("data-theme","light"); }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // Apply accent vars synchronously before paint
  useLayoutEffect(() => {
    applyAccentVars(accent, theme);
    localStorage.setItem(ACCENT_KEY, accent);
  }, [accent, theme]);

  // Apply lang/dir
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir  = "ltr";
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const setTheme  = (v) => setThemeState(["light","dark","grey"].includes(v) ? v : "light");
  const setLang   = (v) => setLangState(["en","fr"].includes(v) ? v : "fr");
  const setAccent = (v) => setAccentState(ACCENT_COLORS[v] ? v : "teal");
  const toggleTheme = () => setThemeState(p => p === "light" ? "dark" : p === "dark" ? "grey" : "light");

  // Simple translation function — always reads from current state, no stale closure
  function t(key, vars) {
    const parts   = key.split(".");
    const resolve = (obj) => parts.reduce((acc, p) => acc?.[p], obj);
    let value = resolve(T[lang]) ?? resolve(T.en) ?? key;
    if (typeof value !== "string") return key;
    if (vars) value = value.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
    return value;
  }

  return (
    <UiContext.Provider value={{ theme, setTheme, toggleTheme, lang, setLang, accent, setAccent, t, ACCENT_COLORS }}>
      {children}
    </UiContext.Provider>
  );
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within UiProvider");
  return ctx;
}
