import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AccentButton, AccentPanel } from "./ThemeControls.jsx";

/**
 * AccentPicker — the accent swatch button used on the public pages.
 *
 * It opens a centred overlay sheet rather than an anchored dropdown: those
 * pages are narrow cards, and an anchored popover overflowed them and clipped
 * half the swatches. A centred sheet is correct at every viewport size.
 * The app header renders <AccentPanel variant="inline" /> instead.
 *
 * The sheet is portalled to <body>. The cards it opens from carry a filled
 * `rise` animation, and an ancestor with a transform becomes the containing
 * block for position:fixed children — which sized the scrim to the card
 * instead of the viewport.
 */
export default function AccentPicker({ compact = false }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <AccentButton compact={compact} onClick={() => setOpen(true)} />
      {open && createPortal(
        <div className="accent-scrim" role="dialog" aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="accent-sheet">
            <AccentPanel variant="sheet" onClose={() => setOpen(false)} />
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
