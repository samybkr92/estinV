/**
 * Backdrop — the fixed layer every glass panel refracts.
 *
 * Order matters: colour blobs first, then the dot grid, then the line work,
 * then the vignette. The blobs give the glass its tint, the grid and lines
 * give it structure to distort — without them a blurred panel looks matte.
 */
export default function Backdrop() {
  return (
    <>
    <div className="bg-layer" aria-hidden="true">
      <i className="bg-b1" /><i className="bg-b2" /><i className="bg-b3" /><i className="bg-b4" />
      <i className="bg-orb-a" /><i className="bg-orb-b" />
      <i className="bg-grid" />

      <svg className="bg-wave" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* accent-tinted sweeps */}
        <path d="M0,72 C18,62 34,82 54,66 C74,50 86,70 100,59" fill="none"
              stroke="var(--accent)" strokeWidth=".28" opacity=".55" />
        <path d="M0,78 C20,70 36,88 56,73 C76,58 88,76 100,66" fill="none"
              stroke="var(--accent)" strokeWidth=".16" opacity=".28" />
        {/* neutral counter-curves */}
        <path d="M0,28 C25,41 40,19 60,31 C80,43 90,24 100,34" fill="none"
              stroke="var(--brd)" strokeWidth=".26" />
        <path d="M0,34 C24,47 42,25 62,37 C82,49 92,31 100,40" fill="none"
              stroke="var(--brd)" strokeWidth=".14" opacity=".6" />
        <path d="M0,48 C22,40 38,56 58,47 C78,38 88,52 100,45" fill="none"
              stroke="var(--brd)" strokeWidth=".12" opacity=".45" />
      </svg>

      <i className="bg-vig" />

    </div>

    {/* Same line work again, drawn ABOVE the glass panels. `.hero` and every
          card carry backdrop-filter: blur(40px), which erases 1px curves that
          sit behind them — so the motif has to be re-stated on top for it to
          read across the panels the way the design shows. */}
      <svg className="bg-wave bg-wave--over" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M0,72 C18,62 34,82 54,66 C74,50 86,70 100,59" fill="none"
              stroke="var(--accent)" strokeWidth=".28" opacity=".42" />
        <path d="M0,78 C20,70 36,88 56,73 C76,58 88,76 100,66" fill="none"
              stroke="var(--accent)" strokeWidth=".16" opacity=".22" />
        <path d="M0,28 C25,41 40,19 60,31 C80,43 90,24 100,34" fill="none"
              stroke="var(--txt)" strokeWidth=".22" opacity=".14" />
        <path d="M0,34 C24,47 42,25 62,37 C82,49 92,31 100,40" fill="none"
              stroke="var(--txt)" strokeWidth=".13" opacity=".10" />
        <path d="M0,48 C22,40 38,56 58,47 C78,38 88,52 100,45" fill="none"
              stroke="var(--txt)" strokeWidth=".12" opacity=".08" />
      </svg>
    </>
  );
}