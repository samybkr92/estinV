import { useMemo } from "react";

export default function Ballpit({ count = 100, colors = ["#0b0a10", "#7cff67", "#46c89d"] }) {
  const balls = useMemo(() => {
    const palette = colors.length ? colors : ["#0b0a10"];
    return Array.from({ length: count }).map((_, i) => ({
      id: i, color: palette[i % palette.length],
      size: 8 + Math.random() * 18,
      left: Math.random() * 100, top: Math.random() * 100,
      duration: 7 + Math.random() * 7, delay: Math.random() * 10,
    }));
  }, [count, colors]);

  return (
    <div className="ballpit">
      {balls.map(b => (
        <span key={b.id} className="ballpit-ball" style={{
          backgroundColor: b.color, width: `${b.size}px`, height: `${b.size}px`,
          left: `${b.left}%`, top: `${b.top}%`,
          animationDuration: `${b.duration}s`, animationDelay: `${b.delay}s`,
        }} />
      ))}
    </div>
  );
}
