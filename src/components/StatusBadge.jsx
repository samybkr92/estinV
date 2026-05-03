import { useUi } from "../context/UiContext.jsx";

export default function StatusBadge({ status, delayMinutes }) {
  const { t } = useUi();
  const cfg = {
    present:  { bg:"rgba(34,197,94,.1)",  color:"#16a34a" },
    delayed:  { bg:"rgba(245,158,11,.1)", color:"#b45309" },
    cancelled:{ bg:"rgba(239,68,68,.1)",  color:"#dc2626" },
  }[status] || { bg:"var(--surface-soft)", color:"var(--text-muted)" };

  const label = {
    present:   t("attendance.present"),
    delayed:   `${t("attendance.delayed")}${delayMinutes ? ` +${delayMinutes}m` : ""}`,
    cancelled: t("attendance.cancelled"),
  }[status] || status;

  return (
    <span className="badge badge--status" style={{ background:cfg.bg, color:cfg.color }}>
      {label}
    </span>
  );
}
