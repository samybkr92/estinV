import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, parseEstinEmail } from "../context/AuthContext.jsx";
import { GraduationCap, BookOpen, ChevronRight, Sparkles, Users } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

// ESTIN group structure per year
const YEAR_GROUPS = {
  "1CP": Array.from({length:12},(_,i)=>`G${i+1}`),
  "2CP": Array.from({length:10},(_,i)=>`G${i+1}`),
  "1CS": Array.from({length:8}, (_,i)=>`G${i+1}`),
  "2CS": { CS:Array.from({length:6},(_,i)=>`G${i+1}`), AI:Array.from({length:6},(_,i)=>`G${i+1}`), IOT:Array.from({length:6},(_,i)=>`G${i+1}`) },
  "3CS": { CS:Array.from({length:6},(_,i)=>`G${i+1}`), AI:Array.from({length:6},(_,i)=>`G${i+1}`), IOT:Array.from({length:6},(_,i)=>`G${i+1}`) },
};

const YEARS    = ["1CP","2CP","1CS","2CS","3CS"];
const SPECS    = [
  { key:"CS",  label:"Cybersécurité" },
  { key:"AI",  label:"Intelligence Artificielle" },
  { key:"IOT", label:"Internet des Objets" },
];
const DEPTS  = ["Informatique & IA","Réseaux & Télécommunications","Systèmes embarqués","Mathématiques","Physique","Autre"];
const TITLES = ["Dr.","Prof.","M.","Mme"];

// Detect if an email looks like a club email (no underscore, no year pattern, no dot before @)
function isClubEmailFormat(email) {
  if (!email || !email.endsWith("@estin.dz")) return false;
  const local = email.split("@")[0].toLowerCase();
  const hasUnderscore = local.includes("_");
  const hasDot        = local.includes(".");
  const hasYear       = /[12](?:cp|cs)/.test(local);
  // Club: no underscore AND no dot AND no year → just "clubname"
  return !hasUnderscore && !hasDot && !hasYear;
}

export default function RoleSelectPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const detected = parseEstinEmail(user?.email || "");

  const [role,       setRole]       = useState(null);   // "student" | "professor"
  const [step,       setStep]       = useState(1);      // 1=pick role  2=details  3=club question  4=club email
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");

  // Student
  const [year,       setYear]       = useState(detected?.year || "1CS");
  const [speciality, setSpeciality] = useState("CS");
  const [section,    setSection]    = useState(detected?.section || "G1");
  const [studentId,  setStudentId]  = useState("");

  // Club affiliation (for students)
  const [inClub,     setInClub]     = useState(false);
  const [clubEmail,  setClubEmail]  = useState("");
  const [clubError,  setClubError]  = useState("");

  // Professor
  const [dept,  setDept]  = useState("Informatique & IA");
  const [title, setTitle] = useState("Dr.");

  const needsSpec = ["2CS","3CS"].includes(year);
  const groups    = needsSpec
    ? (YEAR_GROUPS[year]?.[speciality] || [])
    : (YEAR_GROUPS[year] || []);

  const submitFinal = async (finalClubEmail = null) => {
    if (!user?.id) return;
    setLoading(true); setError("");
    try {
      const body = { userId: user.id, role };
      if (role === "student") {
        Object.assign(body, {
          year, section,
          speciality: needsSpec ? speciality : null,
          studentId,
          ...(finalClubEmail ? { clubEmail: finalClubEmail } : {}),
        });
      }
      if (role === "professor") Object.assign(body, { department: dept, title });

      const res  = await fetch(`${API}/api/auth/role`, {
        method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Échec");
      setUser({ ...user, ...data.user });
      navigate("/dashboard", { state: { fromLogin: true } });
    } catch (e) {
      setError(e.message);
    } finally { setLoading(false); }
  };

  const validateAndSubmitClub = () => {
    if (!clubEmail) { submitFinal(null); return; }
    if (!clubEmail.endsWith("@estin.dz")) { setClubError("L'adresse doit être @estin.dz"); return; }
    if (!isClubEmailFormat(clubEmail))    { setClubError("Format invalide. Ex: soai@estin.dz"); return; }
    // Ensure the student is not trying to use their own email as club email
    if (clubEmail.toLowerCase() === user?.email?.toLowerCase()) { setClubError("Vous ne pouvez pas utiliser votre propre adresse."); return; }
    setClubError("");
    submitFinal(clubEmail);
  };

  const firstName = user?.name?.split(" ")[0] || "là";

  return (
    <div className="role-select-shell">
      <div className="role-select-card">
        <div className="role-select-header">
          <div className="brand-mark" style={{width:44,height:44,fontSize:"1rem",margin:"0 auto 1rem"}}>E</div>
          <h1 className="role-select-title">Bonjour, {firstName} !</h1>
          <p className="role-select-subtitle">Dites-nous votre rôle pour accéder à la plateforme ESTIN.</p>
        </div>

        {/* Step 1 — Pick role */}
        {step === 1 && (
          <div className="role-cards">
            <button className="role-card" onClick={() => { setRole("student"); setStep(2); }}>
              <div className="role-card-icon role-card-icon--student"><GraduationCap size={22}/></div>
              <div style={{flex:1}}>
                <h3>Je suis étudiant(e)</h3>
                <p>Emploi du temps, événements, objets perdus et actualités.</p>
              </div>
              <ChevronRight size={16} style={{color:"var(--text-muted)"}}/>
            </button>
            <button className="role-card" onClick={() => { setRole("professor"); setStep(2); }}>
              <div className="role-card-icon role-card-icon--professor"><BookOpen size={22}/></div>
              <div style={{flex:1}}>
                <h3>Je suis professeur(e)</h3>
                <p>Présences, emplois du temps, événements et actualités.</p>
              </div>
              <ChevronRight size={16} style={{color:"var(--text-muted)"}}/>
            </button>
          </div>
        )}

        {/* Step 2 — Details */}
        {step === 2 && (
          <div className="role-details">
            <button className="role-back-btn" onClick={() => setStep(1)}>← Retour</button>

            {role === "student" && (
              <>
                {detected && (
                  <div className="role-detected-banner">
                    <Sparkles size={12}/>
                    <span>Détecté depuis votre adresse e-mail — veuillez vérifier.</span>
                  </div>
                )}
                <div className="field-group">
                  <label className="field-label">Année académique</label>
                  <div className="role-pill-row">
                    {YEARS.map(y => (
                      <button key={y} type="button" className={`role-pill${year===y?" role-pill--active":""}`}
                        onClick={() => { setYear(y); setSection("G1"); }}>{y}</button>
                    ))}
                  </div>
                </div>

                {needsSpec && (
                  <div className="field-group">
                    <label className="field-label">Spécialité</label>
                    <div className="role-pill-row">
                      {SPECS.map(s => (
                        <button key={s.key} type="button" className={`role-pill${speciality===s.key?" role-pill--active":""}`}
                          onClick={() => { setSpeciality(s.key); setSection("G1"); }}>{s.label}</button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Groupe</label>
                  <div className="role-pill-row" style={{maxHeight:130,overflowY:"auto",paddingRight:4}}>
                    {groups.map(g => (
                      <button key={g} type="button" className={`role-pill${section===g?" role-pill--active":""}`}
                        onClick={() => setSection(g)}>{g}</button>
                    ))}
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">Matricule <span style={{fontWeight:400,color:"var(--text-muted)"}}>(optionnel)</span></label>
                  <div className="field-input-wrapper">
                    <input className="field-input" placeholder="ex. 230012" value={studentId} onChange={e=>setStudentId(e.target.value)}/>
                  </div>
                </div>

                {error && <p className="role-error">{error}</p>}
                <button className="btn-primary btn-primary--full" onClick={() => setStep(3)}>
                  Suivant →
                </button>
              </>
            )}

            {role === "professor" && (
              <>
                <div className="field-group">
                  <label className="field-label">Titre</label>
                  <div className="role-pill-row">
                    {TITLES.map(ti => (
                      <button key={ti} type="button" className={`role-pill${title===ti?" role-pill--active":""}`}
                        onClick={() => setTitle(ti)}>{ti}</button>
                    ))}
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Département</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={dept} onChange={e=>setDept(e.target.value)}>
                      {DEPTS.map(d=><option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                {error && <p className="role-error">{error}</p>}
                <button className="btn-primary btn-primary--full" style={{marginTop:".5rem"}} onClick={() => submitFinal(null)} disabled={loading}>
                  {loading?"Enregistrement…":"Continuer →"}
                </button>
              </>
            )}
          </div>
        )}

        {/* Step 3 — Club question (students only) */}
        {step === 3 && (
          <div className="role-details">
            <button className="role-back-btn" onClick={() => setStep(2)}>← Retour</button>
            <div className="role-club-question">
              <div className="role-club-icon"><Users size={28}/></div>
              <h3>Êtes-vous membre d'un club ?</h3>
              <p className="card-subtitle">Si vous faites partie d'un club ESTIN, vous pouvez lier votre compte club pour publier des événements.</p>
              <div className="role-cards" style={{marginTop:"1rem"}}>
                <button className="role-card" onClick={() => { setInClub(true);  setStep(4); }}>
                  <div style={{flex:1}}><h3>Oui, je suis dans un club</h3><p>Je veux lier mon compte club</p></div>
                  <ChevronRight size={16} style={{color:"var(--text-muted)"}}/>
                </button>
                <button className="role-card" onClick={() => submitFinal(null)}>
                  <div style={{flex:1}}><h3>Non, je suis simple étudiant(e)</h3><p>Accès standard au campus</p></div>
                  <ChevronRight size={16} style={{color:"var(--text-muted)"}}/>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4 — Club email input */}
        {step === 4 && (
          <div className="role-details">
            <button className="role-back-btn" onClick={() => setStep(3)}>← Retour</button>
            <div className="role-club-question">
              <div className="role-club-icon"><Users size={28}/></div>
              <h3>Adresse e-mail de votre club</h3>
              <p className="card-subtitle" style={{marginBottom:"1rem"}}>
                Entrez l'adresse officielle de votre club (format: <code>nomclub@estin.dz</code>).
                Elle doit être différente de votre adresse personnelle.
              </p>
              <div className="field-input-wrapper">
                <input
                  className="field-input"
                  type="email"
                  placeholder="ex. soai@estin.dz"
                  value={clubEmail}
                  onChange={e=>{ setClubEmail(e.target.value); setClubError(""); }}
                  autoFocus
                />
              </div>
              {clubError && <p className="role-error" style={{marginTop:".4rem"}}>{clubError}</p>}
              {error     && <p className="role-error">{error}</p>}
              <button className="btn-primary btn-primary--full" style={{marginTop:".75rem"}} onClick={validateAndSubmitClub} disabled={loading}>
                {loading ? "Enregistrement…" : "Terminer →"}
              </button>
              <button className="role-back-btn" style={{textAlign:"center",marginTop:".5rem"}} onClick={() => submitFinal(null)}>
                Ignorer cette étape
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
