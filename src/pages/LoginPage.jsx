import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import { ShieldCheck, GraduationCap, ArrowLeft, Wifi, WifiOff } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function LoginPage() {
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [online,   setOnline]   = useState(null); // null = checking
  const googleBtnRef = useRef(null);
  const { setUser } = useAuth();
  const { lang }    = useUi();
  const navigate    = useNavigate();
  const isFr = lang === "fr";

  // ── Check server reachability ───────────────────────────
  useEffect(() => {
    fetch(`${API}/api/health`, { signal: AbortSignal.timeout(4000) })
      .then(r => r.ok ? setOnline(true) : setOnline(false))
      .catch(() => setOnline(false));
  }, []);

  // ── Google callback ─────────────────────────────────────
  const handleGoogleCallback = async (credentialResponse) => {
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: credentialResponse.credential }),
      });

      // Parse JSON safely — server ALWAYS returns JSON now
      let data;
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        // Shouldn't happen with our fixed server, but just in case
        console.error("Non-JSON server response:", text.slice(0, 200));
        setError(isFr
          ? "Erreur serveur : réponse inattendue. Vérifiez que le backend est bien démarré."
          : "Server error: unexpected response. Make sure the backend is running."
        );
        setLoading(false);
        return;
      }

      if (res.ok && data.success) {
        setUser(data.user);
        setOnline(true);
        if (data.needsRoleSelection) navigate("/select-role");
        else navigate("/dashboard", { state: { fromLogin: true } });
      } else {
        setError(data.error || (isFr ? "Accès refusé." : "Access denied."));
        setOnline(true);
      }
    } catch (e) {
      console.error("Login network error:", e);
      setError(isFr
        ? "Impossible de joindre le serveur. Assurez-vous que le backend est démarré (`node server.js` sur le port 5000)."
        : "Cannot reach server. Make sure the backend is running (`node server.js` on port 5000)."
      );
      setOnline(false);
    } finally {
      setLoading(false);
    }
  };

  // ── Render Google button ────────────────────────────────
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const renderBtn = () => {
      if (!window.google || !googleBtnRef.current) return;
      try {
        window.google.accounts.id.cancel(); // reset any previous state
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCallback,
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: "popup",
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          width: googleBtnRef.current.offsetWidth || 300,
          text: "continue_with",
          shape: "pill",
          locale: isFr ? "fr" : "en",
        });
      } catch (e) {
        console.error("Google button render error:", e);
      }
    };

    // Retry a few times in case the GSI script hasn't loaded yet
    let attempts = 0;
    const tryRender = () => {
      if (window.google) { renderBtn(); return; }
      if (attempts++ < 10) setTimeout(tryRender, 300);
    };
    tryRender();

    // Also listen for script load
    const script = document.querySelector('script[src*="accounts.google.com"]');
    if (script) script.addEventListener("load", renderBtn);
    return () => script?.removeEventListener("load", renderBtn);
  }, [lang]); // re-render when language changes

  const noClientId = !import.meta.env.VITE_GOOGLE_CLIENT_ID;

  return (
    <div className="login-shell">
      <main className="login-container">
        <div className="login-glass-card">

          {/* ── Branding ──────────────────────────────────── */}
          <div className="login-branding">
            <div className="login-icon-circle">
              <GraduationCap size={28} color="var(--primary)" />
            </div>
            <h1 className="login-title">Estinvents</h1>
            <p className="login-subtitle">
              {isFr ? "Plateforme Campus ESTIN" : "ESTIN Campus Platform"}
            </p>
          </div>

          <div className="login-divider">
            <span>{isFr ? "Portail étudiant & enseignant" : "Student & Faculty Portal"}</span>
          </div>

          {/* ── Server status ─────────────────────────────── */}
          <div className="login-server-status">
            {online === null && (
              <span style={{ color:"rgba(255,255,255,.4)", fontSize:".75rem" }}>
                {isFr ? "Connexion au serveur…" : "Connecting to server…"}
              </span>
            )}
            {online === true && (
              <><Wifi size={12} color="#22c55e"/><span style={{ color:"#22c55e" }}>{isFr ? "Serveur connecté" : "Server connected"}</span></>
            )}
            {online === false && (
              <><WifiOff size={12} color="#ef4444"/><span style={{ color:"#ef4444" }}>
                {isFr ? "Serveur hors ligne — lancez : node server.js" : "Server offline — run: node server.js"}
              </span></>
            )}
          </div>

          {/* ── Google Button ──────────────────────────────── */}
          <div className="login-action-area">
            {noClientId ? (
              <div className="login-setup-notice">
                <p style={{ margin:0 }}>⚙️ {isFr
                  ? <>Ajoutez <code>VITE_GOOGLE_CLIENT_ID=...</code> dans votre fichier <code>.env</code></>
                  : <>Add <code>VITE_GOOGLE_CLIENT_ID=...</code> to your <code>.env</code> file</>
                }</p>
              </div>
            ) : (
              <div ref={googleBtnRef} className="google-btn-wrapper" style={{ minHeight:44 }} />
            )}

            {loading && (
              <p style={{ textAlign:"center", fontSize:".82rem", color:"rgba(255,255,255,.4)", marginTop:".75rem" }}>
                {isFr ? "Vérification en cours…" : "Verifying…"}
              </p>
            )}

            {error && (
              <div className="error-badge" style={{ marginTop:"1rem" }}>
                <ShieldCheck size={14} style={{ flexShrink:0 }}/>
                <span style={{ fontSize:".82rem", lineHeight:1.45 }}>{error}</span>
              </div>
            )}
          </div>

          {/* ── Footer note ───────────────────────────────── */}
          <p className="login-footer-note">
            {isFr
              ? <>Connectez-vous avec votre adresse <strong>@estin.dz</strong>.<br/>Tous les étudiants et enseignants ESTIN peuvent accéder à la plateforme.</>
              : <>Sign in with your <strong>@estin.dz</strong> address.<br/>All ESTIN students and faculty can access the platform.</>
            }
          </p>

          <Link to="/" className="login-return-link">
            <ArrowLeft size={13} />
            {isFr ? "Retour à l'accueil" : "Back to homepage"}
          </Link>
        </div>
      </main>
    </div>
  );
}
