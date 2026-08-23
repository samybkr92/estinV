import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi } from "../context/UiContext.jsx";
import Backdrop from "../components/Backdrop.jsx";
import Icon from "../components/Icon.jsx";
import { ModeSwitch, LangSwitch } from "../components/ThemeControls.jsx";
import AccentPicker from "../components/AccentPicker.jsx";

const API = import.meta.env.VITE_API_URL || "";

export default function LoginPage() {
  const [error,    setError]   = useState("");
  const [loading,  setLoading] = useState(false);
  const [online,   setOnline]  = useState(true);
  const [checking, setChecking]= useState(true);
  const googleBtnRef = useRef(null);
  const { setUser, user } = useAuth();
  const { theme, lang, setLang, t, isRTL } = useUi();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  // Check server
  useEffect(() => {
    // fetch() resolves on 5xx too, so a dead or cold backend was reported as
    // "connected" while sign-in quietly failed. Judge it on the status.
    fetch(`${API}/api/health`, { method:"GET" })
      .then(res => setOnline(res.ok))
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

      // the API reports failures as { error }, older routes as { message }
      if (!res.ok) throw new Error(data?.error || data?.message || "Authentication failed");

      // The API returns { success, emailClass, needsRoleSelection, user } and
      // no JWT — the user object is the session. Only its absence is a failure.
      if (!data?.user) {
        throw new Error(lang === "fr"
          ? "Réponse d'authentification incomplète du serveur."
          : lang === "ar"
          ? "استجابة مصادقة غير مكتملة من الخادم."
          : "Incomplete authentication response from the server.");
      }

      setUser(data.user);
      if (data.token) localStorage.setItem("estinvents_token", data.token);

      // Force navigation to dashboard or role select based on user status
      if (data.needsRoleSelection || !data.user.role || data.user.role === "pending") {
        navigate("/select-role");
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
      // only a genuine network failure means the server is down; a rejected
      // sign-in does not
      if (err.message === "Failed to fetch") setOnline(false);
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
          auto_select: true,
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
        s.onerror = () => setError(
          lang === "fr" ? "Impossible de charger Google Sign-In. Vérifiez votre connexion ou votre bloqueur de publicités."
          : lang === "ar" ? "تعذر تحميل تسجيل الدخول عبر Google. تحقق من اتصالك أو مانع الإعلانات."
          : "Could not load Google Sign-In. Check your connection or ad blocker."
        );
        document.head.appendChild(s);
      }
    }
  }, [lang]);

  const noClientId = !import.meta.env.VITE_GOOGLE_CLIENT_ID;

  return (
    <div className="app-root" dir={isRTL ? "rtl" : "ltr"}>
      <Backdrop />

      <div className="auth-wrap">
        <div className="glass auth-card">
          <div className="center auth-controls" style={{ justifyContent: "center", gap: 8 }}>
            <ModeSwitch compact />
            <AccentPicker compact />
            <LangSwitch compact />
          </div>

          <div className="brand-tile auth-mark">E</div>
          <h1 className="h2 auth-title">{t("login.title")}</h1>
          <p className="label" style={{ marginTop: 6 }}>{t("login.subtitle")}</p>

          <div className="center auth-status" style={{ justifyContent: "center", gap: 7 }}>
            <span className="dot-live dot-live--pulse" style={{ background: online ? "#22C55E" : "#F04444" }} />
            <span className="meta">
              {checking ? t("common.loading") : online ? t("login.serverOnline") : t("login.serverOffline")}
            </span>
          </div>

          <div className="auth-google">
            {loading && (
              <span className="center" style={{ gap: 8 }}>
                <span className="spinner" /><span className="meta">{t("login.authenticating")}</span>
              </span>
            )}
            {/* Never unmounted: Google renders an iframe into this node once, and
                remounting it would leave the user with no sign-in button at all. */}
            <div
              ref={googleBtnRef}
              style={{ colorScheme: "light", display: loading ? "none" : "block" }}
            />
          </div>

          {noClientId && (
            <div className="glass glass--raised glass--r18" style={{ padding: 14, marginTop: 12, boxShadow: "none", textAlign: "start" }}>
              <p className="meta2">
                <b>VITE_GOOGLE_CLIENT_ID</b> — set it in your <code>.env</code> to enable Google sign-in.
              </p>
            </div>
          )}

          {error && (
            <div className="tag tag--red" style={{ marginTop: 14, display: "flex", padding: "10px 14px", borderRadius: 16, letterSpacing: 0, textTransform: "none", fontSize: 11.5, lineHeight: 1.5, textAlign: "start" }}>
              {error}
            </div>
          )}

          <p className="meta auth-note">{t("login.footerNote")}</p>

          <Link to="/" className="btn btn--ghost btn--sm auth-back">
            <Icon name="arrow" size={13} stroke={2.2} style={{ transform: isRTL ? "none" : "scaleX(-1)" }} />
            {t("login.returnHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
