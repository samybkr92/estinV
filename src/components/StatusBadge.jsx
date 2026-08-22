import { useUi } from "../context/UiContext.jsx";

const TONES = {
  present:   "tag--green",
  delayed:   "tag--amber",
  cancelled: "tag--red",
};

export default function StatusBadge({ status, delayMinutes, onClick, title }) {
  const { t } = useUi();
  const label = {
    present:   t("attendance.present"),
    delayed:   `${t("attendance.delayed")}${delayMinutes ? ` +${delayMinutes}m` : ""}`,
    cancelled: t("attendance.cancelled"),
  }[status] || status;

  const cls = `tag ${TONES[status] || ""}`;
  if (onClick) {
    return (
      <button type="button" className={cls} title={title || t("ui.tapToCycle")} onClick={onClick}
        style={{ cursor: "pointer" }}>
        {label}
      </button>
    );
  }
  return <span className={cls}>{label}</span>;
}
