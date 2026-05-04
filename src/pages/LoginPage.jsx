import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { ShieldCheck, GraduationCap, ArrowLeft, ArrowRight, Wifi, WifiOff } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function LoginPage() {
  const [error,    setError]   = useState("");
  const [loading,  setLoading] = useState(false);
  const [online,   setOnline]  = useState(true);
  const [checking, setChecking]= useState(true);
  const googleBtnRef = useRef(null);
  const { setUser } = useAuth();
  const { theme, lang, setLang, t, isRTL } = useUi();
  const navigate = useNavigate();

  // Check server
  useEffect(() => {
    fetch(`${API}/api/health`, { method:"GET" })
      .then(() => setOnline(true))
      .catch(() => setOnline(false))
      .finally(() => setChecking(false));
  }, []);

  const handleGoogleCallback = async (credentialResponse) => {
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/google`, {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ token: credentialResponse.credential }),
      });

      // Always try to parse JSON — our server now always returns JSON
      let data;
      try {
        data = await res.json();
      } catch (e) {
        throw new Error(lang === "fr" 
          ? "Impossible de lire la réponse du serveur."
          : "Invalid response from server.");
      }

      if (!res.ok) throw new Error(data.message || "Authentication failed");
      
      setUser(data.user);
      localStorage.setItem("estinvents_token", data.token);

      // Force navigation to dashboard or role select based on user status
      if (!data.user.role || data.user.role === "pending") {
        navigate("/role-select");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Google Auth Error:", err);
      setError(
        err.message === "Failed to fetch" 
          ? (lang === "fr" 
          ? "Impossible de joindre le serveur. Assurez-vous que le backend est démarré sur le port 5000."
          : "Cannot reach server. Make sure the backend is running on port 5000.")
          : err.message
      );
      setOnline(false);
    } finally { setLoading(false); }
  };

  // Re-render Google button when language changes
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const renderBtn = () => {
      if (!window.google || !googleBtnRef.current) return;
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCallback,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          width: "100%",
          text: "continue_with",
          shape: "pill",
          locale: lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en",
        });
      } catch(e) { console.error("Google init error:", e); }
    };

    if (window.google) { renderBtn(); }
    else {
      const script = document.querySelector('script[src*="accounts.google.com"]');
      if (script) {
        script.addEventListener("load", renderBtn);
        return () => script.removeEventListener("load", renderBtn);
      } else {
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true; s.defer = true; s.onload = renderBtn;
        document.head.appendChild(s);
      }
    }
  }, [lang]);

  const noClientId = !import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const LANGS = [
    { code:"fr", label:"FR" },
    { code:"en", label:"EN" },
    { code:"ar", label:"عر" },
  ];

  const backText = lang === "ar" ? "العودة للموقع" : lang === "en" ? "Back to site" : "Retour au site";

  return (
    <div className="app-shell login-shell" dir={isRTL ? "rtl" : "ltr"}>
      <main className="login-container">
        <div className="login-glass-card" style={{ position:"relative" }}>
          <Link to="/" className="btn-ghost" style={{ position:"absolute", top:"1rem", [isRTL ? "right" : "left"]:"1rem", color:"var(--text-muted)", fontSize:".85rem", display: "flex", alignItems: "center", gap: ".4rem" }}>
            {isRTL ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
            {backText}
          </Link>

          {/* Language selector on login page */}
          <div className="login-lang-row">
            {LANGS.map(l => (
              <button
                key={l.code}
                className={`login-lang-btn${lang === l.code ? " login-lang-btn--active" : ""}`}
                onClick={() => setLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Branding */}
          <div className="login-branding">
            <div className="login-icon-circle">
              <GraduationCap size={28} color="var(--primary)" />
            </div>
            <h1 className="login-title">{t("login.title")}</h1>
            <p className="login-subtitle">{t("login.subtitle")}</p>
          </div>

          <div className="login-divider">
            <span>{t("login.portal")}</span>
          </div>

          {/* Server status */}
          {!checking && (
            <div className="login-server-status">
              {online
                ? <><Wifi size={12} color="#22c55e" /><span style={{color:"#22c55e"}}>{t("login.serverOnline")}</span></>
                : <><WifiOff size={12} color="#ef4444" /><span style={{color:"#ef4444"}}>{t("login.serverOffline")}</span></>
              }
            </div>
          )}

          {/* Google Button */}
          <div className="login-action-area">
            {noClientId ? (
              <div className="login-setup-notice">
                <p>⚙️ Add <code>VITE_GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_ID</code> to your <code>.env</code> file to enable login.</p>
              </div>
            ) : (
              <div ref={googleBtnRef} className="google-btn-wrapper" />
            )}

            {loading && (
              <p style={{ textAlign:"center", fontSize:".85rem", color:"rgba(255,255,255,.4)", marginTop:".8rem" }}>
                {t("login.authenticating")}
              </p>
            )}

            {error && (
              <div className="error-badge">
                <ShieldCheck size={15} />
                <span>{error}</span>
              </div>
            )}
          </div>

          <p className="login-footer-note">{t("login.footerNote")}</p>

          <Link to="/" className="login-return-link">
            <ArrowLeft size={13} />
            {t("login.returnHome")}
          </Link>
        </div>
      </main>
    </div>
  );
}
