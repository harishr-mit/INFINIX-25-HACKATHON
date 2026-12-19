/** Tiny inline trend line (SVG, no deps). `data` = numbers oldest→newest; stroke uses currentColor so tint it with a text-* class. */
export function Sparkline({ data, width = 96, height = 28, fill = true, className }: { data: number[]; width?: number; height?: number; fill?: boolean; className?: string }) {
  if (data.length < 2) return <svg width={width} height={height} className={className} aria-hidden />;
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1, p = 2;
  const pts = data.map((v, i) => [p + (i / (data.length - 1)) * (width - 2 * p), height - p - ((v - min) / span) * (height - 2 * p)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className ?? "text-primary"} aria-hidden>
      {fill && <path d={`${d} L${width - p},${height} L${p},${height} Z`} fill="currentColor" opacity={0.14} />}
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
