import { Link } from "react-router-dom";
import { useUi } from "../context/UiContext.jsx";
import Backdrop from "../components/Backdrop.jsx";
import Icon from "../components/Icon.jsx";

export default function NotFoundPage() {
  const { t, isRTL } = useUi();
  return (
    <div className="app-root" dir={isRTL ? "rtl" : "ltr"}>
      <Backdrop />
      <div className="auth-wrap">
        <div className="glass auth-card">
          <div className="clock-hero num" style={{ fontSize: 76 }}>404</div>
          <h1 className="h2" style={{ marginTop: 8 }}>Page not found</h1>
          <p className="body" style={{ marginTop: 8 }}>
            The page you are looking for doesn’t exist or has been moved.
          </p>
          <Link to="/" className="btn btn--accent" style={{ marginTop: 20 }}>
            <Icon name="arrow" size={14} stroke={2.3} style={{ transform: isRTL ? "none" : "scaleX(-1)" }} />
            {t("login.returnHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
