export function SkeletonLine({ width = "100%", height = 12, style = {} }) {
  return <span className="sk" style={{ display: "block", width, height, marginBottom: 8, ...style }} />;
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div style={{ padding: "4px 0" }}>
      <SkeletonLine width="55%" height={14} />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLine key={i} width={i % 2 === 0 ? "100%" : "78%"} height={10} />
      ))}
    </div>
  );
}

export function SkeletonEventGrid({ count = 6 }) {
  return (
    <div className="grid grid-auto">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass card glass--r28">
          <SkeletonLine width="38%" height={9} />
          <SkeletonLine width="86%" height={14} />
          <SkeletonLine width="64%" height={10} />
          <SkeletonLine width="100%" height={10} style={{ marginBottom: 0 }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="stack-sm">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="lrow" style={{ gap: 14 }}>
          {Array.from({ length: cols }).map((_, i) => (
            <SkeletonLine key={i} width={`${18 + ((i * (r + 1)) % 3) * 12}%`} height={10} style={{ marginBottom: 0 }} />
          ))}
        </div>
      ))}
    </div>
  );
}
