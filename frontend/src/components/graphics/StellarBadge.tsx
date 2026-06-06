/**
 * Circular stamp badge with text following a full-circle path.
 */
export function StellarBadge({ size = 110 }: { size?: number }) {
  const cx = size / 2;
  const outerR = cx - 3;
  const innerR = cx - 10;
  const textR = cx - 7;

  // Full-circle path: two semicircular arcs
  const circlePath = `M ${cx},${cx} m -${textR},0 a ${textR},${textR} 0 1,1 ${textR * 2},0 a ${textR},${textR} 0 1,1 -${textR * 2},0`;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      aria-hidden="true"
      className="text-primary flex-shrink-0"
    >
      {/* Outer ring */}
      <circle cx={cx} cy={cx} r={outerR} stroke="currentColor" strokeWidth="1" opacity="0.5" />
      {/* Inner ring */}
      <circle cx={cx} cy={cx} r={innerR} stroke="currentColor" strokeWidth="0.75" opacity="0.3" />

      {/* 12 tick marks on outer ring */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const long = i % 3 === 0;
        const r1 = outerR - (long ? 5 : 3);
        const x1 = cx + outerR * Math.cos(angle);
        const y1 = cx + outerR * Math.sin(angle);
        const x2 = cx + r1 * Math.cos(angle);
        const y2 = cx + r1 * Math.sin(angle);
        return (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="currentColor" strokeWidth={long ? 1.5 : 0.75}
            opacity={long ? 0.7 : 0.35} />
        );
      })}

      {/* Circular text — full orbit */}
      <defs>
        <path id="badge-full-circle" d={circlePath} />
      </defs>
      <text fontSize="6.5" fill="currentColor" opacity="0.85" letterSpacing="2.2" fontWeight="600">
        <textPath href="#badge-full-circle" startOffset="0%">
          BUILT ON STELLAR · SOROBAN ·
        </textPath>
      </text>

      {/* Centre asterisk */}
      {[0, 45, 90, 135].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const len = 5.5;
        return (
          <line key={deg}
            x1={cx - len * Math.cos(rad)} y1={cx - len * Math.sin(rad)}
            x2={cx + len * Math.cos(rad)} y2={cx + len * Math.sin(rad)}
            stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
        );
      })}
      <circle cx={cx} cy={cx} r={2} fill="currentColor" opacity="0.9" />
    </svg>
  );
}
