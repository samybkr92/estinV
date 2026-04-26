export function SkeletonLine({ width = "100%", height = "1rem", style = {} }) {
  return (
    <span className="skeleton-shimmer" style={{ display:"block", width, height, borderRadius:"var(--r-sm)", marginBottom:".6rem", ...style }}/>
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="skeleton-card" style={{ padding:"1rem 0" }}>
      <SkeletonLine width="60%" height="1.1rem"/>
      {Array.from({length: lines}).map((_, i) => (
        <SkeletonLine key={i} width={i % 2 === 0 ? "100%" : "80%"} height=".85rem"/>
      ))}
    </div>
  );
}

export function SkeletonEventGrid({ count = 6 }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))", gap:".85rem" }}>
      {Array.from({length: count}).map((_, i) => (
        <div key={i} className="card" style={{ padding:"1.2rem" }}>
          <SkeletonLine width="40%" height=".7rem"/>
          <SkeletonLine width="85%" height="1rem"/>
          <SkeletonLine width="65%" height=".75rem"/>
          <SkeletonLine width="100%" height=".75rem"/>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <div className="skeleton-table-wrap">
      <div className="skeleton-table-row skeleton-table-row--header">
        {Array.from({length: cols}).map((_,i) => (
          <SkeletonLine key={i} width={`${60 + (i % 3)*20}px`} height=".75rem" style={{ marginBottom:0 }}/>
        ))}
      </div>
      {Array.from({length: rows}).map((_, r) => (
        <div key={r} className="skeleton-table-row">
          {Array.from({length: cols}).map((_,i) => (
            <SkeletonLine key={i} width={`${50 + (i*r % 4)*15}px`} height=".75rem" style={{ marginBottom:0 }}/>
          ))}
        </div>
      ))}
    </div>
  );
}
