import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-wrap" style={{ background: "var(--bg)" }}>
          <div className="glass auth-card">
            <div className="itile itile--lg" style={{ margin: "0 auto 14px", background: "rgba(240,68,68,.14)", color: "#F04444" }}>!</div>
            <h2 className="h2">Something went wrong</h2>
            <p className="body" style={{ marginTop: 8 }}>
              {this.state.error?.message || "An unexpected error occurred."}
            </p>
            <div className="row" style={{ justifyContent: "center", marginTop: 20, gap: 8 }}>
              <button type="button" className="btn btn--accent"
                onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = "/dashboard"; }}>
                Go to Dashboard
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
