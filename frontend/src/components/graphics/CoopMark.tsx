/**
 * Refined cooperative emblem:
 * - Outer dashed compass ring with 24 tick marks
 * - Mid solid ring
 * - Hexagon (honeycomb / cooperative structure)
 * - Six member nodes at hexagon vertices with connecting arcs
 * - Prominent central plant / sprout
 */
export function CoopMark({
  className = "",
  size = 480,
}: {
  className?: string;
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;

  const outerR   = cx - 12;
  const midR     = cx * 0.72;
  const hexR     = cx * 0.50;
  const innerR   = cx * 0.28;
  const plantH   = cx * 0.42; // how tall the plant grows above centre

  // Hexagon points
  const hexPoints = Array.from({ length: 6 }).map((_, i) => {
    const angle = (i * 60 - 90) * (Math.PI / 180);
    return { x: cx + hexR * Math.cos(angle), y: cy + hexR * Math.sin(angle) };
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* ── Outer compass ring ─────────────────────────────── */}
      <circle cx={cx} cy={cy} r={outerR}
        stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" opacity="0.25" />

      {/* 24 compass ticks */}
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i * 15 * Math.PI) / 180;
        const major = i % 6 === 0;
        const minor = i % 3 === 0;
        const len = major ? 12 : minor ? 7 : 4;
        const r1 = outerR;
        const r2 = outerR - len;
        return (
          <line key={i}
            x1={cx + r1 * Math.cos(angle)} y1={cy + r1 * Math.sin(angle)}
            x2={cx + r2 * Math.cos(angle)} y2={cy + r2 * Math.sin(angle)}
            stroke="currentColor"
            strokeWidth={major ? 1.5 : 0.75}
            opacity={major ? 0.55 : minor ? 0.35 : 0.18}
          />
        );
      })}

      {/* ── Mid ring ───────────────────────────────────────── */}
      <circle cx={cx} cy={cy} r={midR}
        stroke="currentColor" strokeWidth="1.5" opacity="0.35" />

      {/* ── Hexagon ────────────────────────────────────────── */}
      <polygon
        points={hexPoints.map(p => `${p.x},${p.y}`).join(" ")}
        stroke="currentColor" strokeWidth="1.5" opacity="0.50"
      />

      {/* Member nodes at hexagon vertices */}
      {hexPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={5}
          fill="currentColor" opacity="0.65" />
      ))}

      {/* Spokes from centre to each node */}
      {hexPoints.map((p, i) => (
        <line key={`s${i}`}
          x1={cx} y1={cy} x2={p.x} y2={p.y}
          stroke="currentColor" strokeWidth="0.75" opacity="0.20" />
      ))}

      {/* ── Inner ring ─────────────────────────────────────── */}
      <circle cx={cx} cy={cy} r={innerR}
        stroke="currentColor" strokeWidth="1" opacity="0.40" />

      {/* ── Central plant / sprout ─────────────────────────── */}
      {/* Main stem — tall, prominent */}
      <line x1={cx} y1={cy + innerR * 0.5}
            x2={cx} y2={cy - plantH}
        stroke="currentColor" strokeWidth="2.5"
        strokeLinecap="round" opacity="0.90"
        filter="url(#glow)"
      />

      {/* Lower-left leaf */}
      <path
        d={`M ${cx} ${cy - plantH * 0.20}
            C ${cx - cx*0.12} ${cy - plantH * 0.38}
              ${cx - cx*0.16} ${cy - plantH * 0.52}
              ${cx} ${cy - plantH * 0.46}`}
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        fill="none" opacity="0.80"
      />
      {/* Lower-right leaf */}
      <path
        d={`M ${cx} ${cy - plantH * 0.20}
            C ${cx + cx*0.12} ${cy - plantH * 0.38}
              ${cx + cx*0.16} ${cy - plantH * 0.52}
              ${cx} ${cy - plantH * 0.46}`}
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        fill="none" opacity="0.80"
      />

      {/* Upper-left leaf */}
      <path
        d={`M ${cx} ${cy - plantH * 0.55}
            C ${cx - cx*0.10} ${cy - plantH * 0.68}
              ${cx - cx*0.13} ${cy - plantH * 0.80}
              ${cx} ${cy - plantH * 0.75}`}
        stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
        fill="none" opacity="0.72"
      />
      {/* Upper-right leaf */}
      <path
        d={`M ${cx} ${cy - plantH * 0.55}
            C ${cx + cx*0.10} ${cy - plantH * 0.68}
              ${cx + cx*0.13} ${cy - plantH * 0.80}
              ${cx} ${cy - plantH * 0.75}`}
        stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
        fill="none" opacity="0.72"
      />

      {/* Top bud — glowing dot */}
      <circle cx={cx} cy={cy - plantH} r={5}
        fill="currentColor" opacity="1"
        filter="url(#glow)"
      />

      {/* Centre dot */}
      <circle cx={cx} cy={cy} r={4}
        fill="currentColor" opacity="0.80" />
    </svg>
  );
}
