import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="notfound-shell">
      <div className="notfound-content">
        <div className="notfound-code">404</div>
        <h1 className="notfound-title">Page Not Found</h1>
        <p className="notfound-text">The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn-primary" style={{ textDecoration: "none", marginTop: "1.5rem" }}>
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
