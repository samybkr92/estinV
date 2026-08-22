import { createContext, useContext, useState } from "react";

const STORAGE_KEY = "estinvents_user";
const AuthContext  = createContext(null);

export function parseEstinEmail(email) {
  if (!email) return null;
  const local = email.split("@")[0].toLowerCase().replace(/_/g, ".");
  const parts = local.split(".");
  const yearMap = { "1cp":"1CP","2cp":"2CP","1cs":"1CS","2cs":"2CS","3cs":"3CS" };
  let year = null, section = null;
  for (let i = 0; i < parts.length; i++) {
    const m = parts[i].match(/^([123])(cp|cs)(\d*)$/);
    if (m) {
      year = yearMap[`${m[1]}${m[2]}`];
      if (m[3]) { section = `G${m[3]}`; }
      else if (i + 1 < parts.length && /^g\d+$/.test(parts[i+1]))
        section = `G${parts[i+1].match(/\d+/)[0]}`;
      break;
    }
  }
  return year ? { year, section } : null;
}

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => {
    try { const s = localStorage.getItem(STORAGE_KEY); return s ? JSON.parse(s) : null; }
    catch { return null; }
  });

  const setUser    = (u) => { setUserState(u); u ? localStorage.setItem(STORAGE_KEY, JSON.stringify(u)) : localStorage.removeItem(STORAGE_KEY); };
  const updateUser = (updates) => setUser({ ...user, ...updates });
  const signOut    = () => setUser(null);

  const role = user?.role;
  const isStudent       = role === "student";
  const isProfessor     = role === "professor";
  const isClubMember    = role === "club_member";
  const isAdministration= role === "administration";
  const isAdmin         = role === "admin";

  // A student who linked a club address in role selection posts on that club's
  // behalf: the role stays "student" so they keep student-side features, but
  // they gain the club posting rights. Mirrored server-side in server.js.
  const hasLinkedClub = Boolean(user?.clubEmail);
  const postsForClub  = isClubMember || hasLinkedClub;

  // Permissions — as per specification
  // Events: clubs + professors + administration + admin
  const canCreateEvent      = postsForClub || isProfessor || isAdministration || isAdmin;
  // Schedule: professors + administration + admin
  const canManageSchedule   = isProfessor || isAdministration || isAdmin;
  // Attendance: professors + administration + admin
  const canManageAttendance = isProfessor || isAdministration || isAdmin;
  // News: clubs + professors + administration + admin
  const canPostNews         = postsForClub || isProfessor || isAdministration || isAdmin;
  // Lost & Found: every logged-in user
  const canReportLostFound  = Boolean(user);

  // Admin can modify anything; others only their own
  const isOwnerOf = (ownerEmail) => {
    if (isAdmin) return true;
    return user?.email && ownerEmail &&
      user.email.toLowerCase() === ownerEmail.toLowerCase();
  };

  return (
    <AuthContext.Provider value={{
      user, setUser, updateUser, signOut,
      isStudent, isProfessor, isClubMember, isAdministration, isAdmin, hasLinkedClub,
      canCreateEvent, canManageSchedule, canManageAttendance, canPostNews, canReportLostFound,
      isOwnerOf,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
