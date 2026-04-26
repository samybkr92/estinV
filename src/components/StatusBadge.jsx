export default function StatusBadge({ status, delayMinutes }) {
  const cfg = {
    present:  { bg:"rgba(34,197,94,.1)",  color:"#16a34a", textFr:"Présent",             textEn:"Present" },
    delayed:  { bg:"rgba(245,158,11,.1)", color:"#b45309", textFr:`En retard${delayMinutes ? ` +${delayMinutes}m` : ""}`, textEn:`Delayed${delayMinutes ? ` +${delayMinutes}m` : ""}` },
    cancelled:{ bg:"rgba(239,68,68,.1)",  color:"#dc2626", textFr:"Annulé",              textEn:"Cancelled" },
  }[status] || { bg:"var(--surface-soft)", color:"var(--text-muted)", textFr:status, textEn:status };

  return (
    <span className="badge badge--status" style={{ background:cfg.bg, color:cfg.color }}>
      {cfg.textFr}
    </span>
  );
}
