import { useState, useEffect } from "react";

export default function WelcomeMessage({ name }) {
  const fullText = name ? `Welcome ${name} to Estinvents` : "Welcome to Estinvents";
  const [displayText, setDisplayText] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayText(""); setDone(false);
    let i = 0;
    const timer = setInterval(() => {
      if (i < fullText.length) { setDisplayText(fullText.slice(0, i + 1)); i++; }
      else { setDone(true); clearInterval(timer); }
    }, 45);
    return () => clearInterval(timer);
  }, [fullText]);

  return (
    <h2 className={`card-title welcome-message${done ? " welcome-message--done" : ""}`} style={{ fontSize: "1.25rem" }}>
      <span className="welcome-text">{displayText}</span>
      {!done && <span className="welcome-cursor" aria-hidden="true" />}
    </h2>
  );
}
