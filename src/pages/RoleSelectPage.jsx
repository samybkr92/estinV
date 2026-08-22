import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Backdrop from "../components/Backdrop.jsx";
import { useAuth, parseEstinEmail } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { GraduationCap, BookOpen, ChevronRight, Sparkles, Users } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "";

const YEAR_GROUPS = {
  "1CP": Array.from({length:12},(_,i)=>`G${i+1}`),
  "2CP": Array.from({length:10},(_,i)=>`G${i+1}`),
  "1CS": Array.from({length:8}, (_,i)=>`G${i+1}`),
  "2CS": { CS:Array.from({length:6},(_,i)=>`G${i+1}`), AI:Array.from({length:6},(_,i)=>`G${i+1}`), IOT:Array.from({length:6},(_,i)=>`G${i+1}`) },
  "3CS": { CS:Array.from({length:6},(_,i)=>`G${i+1}`), AI:Array.from({length:6},(_,i)=>`G${i+1}`), IOT:Array.from({length:6},(_,i)=>`G${i+1}`) },
};

const YEARS    = ["1CP","2CP","1CS","2CS","3CS"];
const DEPTS    = ["Informatique & IA","Réseaux & Télécommunications","Systèmes embarqués","Mathématiques","Physique","Autre"];
const TITLES   = ["Dr.","Prof.","M.","Mme"];

const SPECS = [
  { key:"CS",  fr:"Cybersécurité",            en:"Cybersecurity",          ar:"الأمن المعلوماتي"    },
  { key:"AI",  fr:"Intelligence Artificielle", en:"Artificial Intelligence", ar:"الذكاء الاصطناعي"  },
  { key:"IOT", fr:"Internet des Objets",       en:"Internet of Things",     ar:"إنترنت الأشياء"      },
];

function isClubEmailFormat(email) {
  if (!email || !email.endsWith("@estin.dz")) return false;
  const local = email.split("@")[0].toLowerCase();
  return !local.includes("_") && !local.includes(".") && !/[12](?:cp|cs)/.test(local);
}

export default function RoleSelectPage() {
  const { user, setUser } = useAuth();
  const { t, lang, isRTL } = useUi();
  const navigate = useNavigate();
  const detected = parseEstinEmail(user?.email || "");

  const [role,       setRole]       = useState(null);
  const [step,       setStep]       = useState(1);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");

  const [year,       setYear]       = useState(detected?.year || "1CS");
  const [speciality, setSpeciality] = useState("CS");
  const [section,    setSection]    = useState(detected?.section || "G1");
  const [studentId,  setStudentId]  = useState("");

  const [inClub,    setInClub]    = useState(false);
  const [clubEmail, setClubEmail] = useState("");
  const [clubError, setClubError] = useState("");

  const [dept,  setDept]  = useState("Informatique & IA");
  const [title, setTitle] = useState("Dr.");

  const needsSpec = ["2CS","3CS"].includes(year);
  const groups    = needsSpec
    ? (YEAR_GROUPS[year]?.[speciality] || [])
    : (YEAR_GROUPS[year] || []);

  const specLabel = (s) => s[lang] || s.fr;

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
      if (!res.ok) throw new Error(data.error || "Failed");
      setUser({ ...user, ...data.user });
      navigate("/dashboard", { state: { fromLogin: true } });
    } catch (e) {
      setError(e.message);
    } finally { setLoading(false); }
  };

  const validateAndSubmitClub = () => {
    if (!clubEmail) { submitFinal(null); return; }
    if (!clubEmail.endsWith("@estin.dz")) {
      setClubError(lang === "ar" ? "يجب أن يكون العنوان @estin.dz" : "L'adresse doit être @estin.dz");
      return;
    }
    if (!isClubEmailFormat(clubEmail)) {
      setClubError(lang === "ar" ? "صيغة غير صحيحة. مثال: soai@estin.dz" : "Format invalide. Ex: soai@estin.dz");
      return;
    }
    if (clubEmail.toLowerCase() === user?.email?.toLowerCase()) {
      setClubError(lang === "ar" ? "لا يمكنك استخدام عنوانك الشخصي." : "Vous ne pouvez pas utiliser votre propre adresse.");
      return;
    }
    setClubError("");
    submitFinal(clubEmail);
  };

  const firstName = user?.name?.split(" ")[0] || (lang === "ar" ? "هناك" : "là");

  return (
    <div className="app-root role-select-shell" dir={isRTL ? "rtl" : "ltr"}>
      <Backdrop />
      <div className="glass role-select-card">
        <div className="role-select-header">
          <div className="brand-mark" style={{width:44,height:44,fontSize:"1rem",margin:"0 auto 1rem"}}>E</div>
          <h1 className="role-select-title">{t("roleSelect.hello", { name: firstName })}</h1>
          <p className="role-select-subtitle">{t("roleSelect.subtitle")}</p>
        </div>

        {/* ── Step 1 — Pick role ── */}
        {step === 1 && (
          <div className="role-cards">
            <button className="role-card" onClick={() => { setRole("student"); setStep(2); }}>
              <div className="role-card-icon role-card-icon--student"><GraduationCap size={22}/></div>
              <div style={{flex:1}}>
                <h3>{t("roleSelect.iAmStudent")}</h3>
                <p>{t("roleSelect.studentDesc")}</p>
              </div>
              <ChevronRight size={16} style={{color:"var(--text-muted)", transform: isRTL ? "scaleX(-1)" : "none"}}/>
            </button>
            <button className="role-card" onClick={() => { setRole("professor"); setStep(2); }}>
              <div className="role-card-icon role-card-icon--professor"><BookOpen size={22}/></div>
              <div style={{flex:1}}>
                <h3>{t("roleSelect.iAmProfessor")}</h3>
                <p>{t("roleSelect.professorDesc")}</p>
              </div>
              <ChevronRight size={16} style={{color:"var(--text-muted)", transform: isRTL ? "scaleX(-1)" : "none"}}/>
            </button>
          </div>
        )}

        {/* ── Step 2 — Details ── */}
        {step === 2 && (
          <div className="role-details">
            <button className="role-back-btn" onClick={() => setStep(1)}>{t("roleSelect.back")}</button>

            {role === "student" && (
              <>
                {detected && (
                  <div className="role-detected-banner">
                    <Sparkles size={12}/>
                    <span>{t("roleSelect.detected")}</span>
                  </div>
                )}
                <div className="field-group">
                  <label className="field-label">{t("roleSelect.academicYear")}</label>
                  <div className="role-pill-row">
                    {YEARS.map(y => (
                      <button key={y} type="button"
                        className={`role-pill${year===y?" role-pill--active":""}`}
                        onClick={() => { setYear(y); setSection("G1"); }}>
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                {needsSpec && (
                  <div className="field-group">
                    <label className="field-label">{t("roleSelect.speciality")}</label>
                    <div className="role-pill-row">
                      {SPECS.map(s => (
                        <button key={s.key} type="button"
                          className={`role-pill${speciality===s.key?" role-pill--active":""}`}
                          onClick={() => { setSpeciality(s.key); setSection("G1"); }}>
                          {specLabel(s)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">{t("roleSelect.group")}</label>
                  <div className="role-pill-row" style={{maxHeight:130,overflowY:"auto",paddingRight:4}}>
                    {groups.map(g => (
                      <button key={g} type="button"
                        className={`role-pill${section===g?" role-pill--active":""}`}
                        onClick={() => setSection(g)}>
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">
                    {t("roleSelect.studentId")} <span style={{fontWeight:400,color:"var(--text-muted)"}}>({lang==="ar"?"اختياري":"optionnel"})</span>
                  </label>
                  <div className="field-input-wrapper">
                    <input className="field-input" placeholder={t("roleSelect.matricule")} value={studentId} onChange={e=>setStudentId(e.target.value)}/>
                  </div>
                </div>

                {error && <p className="role-error">{error}</p>}
                <button className="btn-primary btn-primary--full" onClick={() => setStep(3)}>
                  {t("roleSelect.next")}
                </button>
              </>
            )}

            {role === "professor" && (
              <>
                <div className="field-group">
                  <label className="field-label">{t("roleSelect.title")}</label>
                  <div className="role-pill-row">
                    {TITLES.map(ti => (
                      <button key={ti} type="button"
                        className={`role-pill${title===ti?" role-pill--active":""}`}
                        onClick={() => setTitle(ti)}>
                        {ti}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">{t("roleSelect.dept")}</label>
                  <div className="field-input-wrapper">
                    <select className="field-input" value={dept} onChange={e=>setDept(e.target.value)}>
                      {DEPTS.map(d=><option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                {error && <p className="role-error">{error}</p>}
                <button className="btn-primary btn-primary--full" style={{marginTop:".5rem"}} onClick={() => submitFinal(null)} disabled={loading}>
                  {loading ? t("roleSelect.saving") : t("roleSelect.continue")}
                </button>
              </>
            )}
          </div>
        )}

        {/* ── Step 3 — Club question ── */}
        {step === 3 && (
          <div className="role-details">
            <button className="role-back-btn" onClick={() => setStep(2)}>{t("roleSelect.back")}</button>
            <div className="role-club-question">
              <div className="role-club-icon"><Users size={28}/></div>
              <h3>{t("roleSelect.clubQuestion")}</h3>
              <p className="card-subtitle">{t("roleSelect.clubDesc")}</p>
              <div className="role-cards" style={{marginTop:"1rem"}}>
                <button className="role-card" onClick={() => { setInClub(true); setStep(4); }}>
                  <div style={{flex:1}}>
                    <h3>{t("roleSelect.inClub")}</h3>
                    <p>{t("roleSelect.inClubDesc")}</p>
                  </div>
                  <ChevronRight size={16} style={{color:"var(--text-muted)", transform: isRTL ? "scaleX(-1)" : "none"}}/>
                </button>
                <button className="role-card" onClick={() => submitFinal(null)}>
                  <div style={{flex:1}}>
                    <h3>{t("roleSelect.noClub")}</h3>
                    <p>{t("roleSelect.noClubDesc")}</p>
                  </div>
                  <ChevronRight size={16} style={{color:"var(--text-muted)", transform: isRTL ? "scaleX(-1)" : "none"}}/>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 4 — Club email ── */}
        {step === 4 && (
          <div className="role-details">
            <button className="role-back-btn" onClick={() => setStep(3)}>{t("roleSelect.back")}</button>
            <div className="role-club-question">
              <div className="role-club-icon"><Users size={28}/></div>
              <h3>{t("roleSelect.clubEmailTitle")}</h3>
              <p className="card-subtitle" style={{marginBottom:"1rem"}}>{t("roleSelect.clubEmailDesc")}</p>
              <div className="field-input-wrapper" style={{width:"100%"}}>
                <input
                  className="field-input"
                  type="email"
                  placeholder={t("roleSelect.clubEmailPlaceholder")}
                  value={clubEmail}
                  onChange={e=>{ setClubEmail(e.target.value); setClubError(""); }}
                  autoFocus
                />
              </div>
              {clubError && <p className="role-error" style={{marginTop:".4rem"}}>{clubError}</p>}
              {error     && <p className="role-error">{error}</p>}
              <button className="btn-primary btn-primary--full" style={{marginTop:".75rem"}} onClick={validateAndSubmitClub} disabled={loading}>
                {loading ? t("roleSelect.saving") : t("roleSelect.finish")}
              </button>
              <button className="role-back-btn" style={{textAlign:"center",marginTop:".5rem"}} onClick={() => submitFinal(null)}>
                {t("roleSelect.skip")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
