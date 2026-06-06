/**
 * Ubuntu mark — two arms rise from the base, arc inward, and meet at a
 * shared centre point. From that meeting, leaves fan upward: what the
 * collective makes possible.
 *
 * "I am because we are."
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
  const s = size / 480; // scale factor

  // ── Shared meeting point (where arms converge, leaves emerge) ──────
  const mx = cx;
  const my = cy + 60 * s;

  // ── Leaf helper ───────────────────────────────────────────────────
  // Draws a filled teardrop leaf from base (bx,by) at `angleDeg` from
  // vertical (0 = straight up), with given length and width.
  function leaf(
    bx: number,
    by: number,
    angleDeg: number,
    len: number,
    w: number,
  ) {
    const θ = (angleDeg - 90) * (Math.PI / 180); // 0° = upward
    const ax = Math.cos(θ);   // axis unit x
    const ay = Math.sin(θ);   // axis unit y
    const px = -ay;           // perp unit x
    const py = ax;            // perp unit y
    const tx = bx + len * ax;
    const ty = by + len * ay;
    const hw = w / 2;

    // Control points create a plump-belly taper from base to tip
    const c1x = bx + 0.28 * len * ax + hw * px;
    const c1y = by + 0.28 * len * ay + hw * py;
    const c2x = bx + 0.72 * len * ax + hw * px;
    const c2y = by + 0.72 * len * ay + hw * py;
    const c3x = bx + 0.72 * len * ax - hw * px;
    const c3y = by + 0.72 * len * ay - hw * py;
    const c4x = bx + 0.28 * len * ax - hw * px;
    const c4y = by + 0.28 * len * ay - hw * py;

    return `M ${bx} ${by}
      C ${c1x} ${c1y} ${c2x} ${c2y} ${tx} ${ty}
      C ${c3x} ${c3y} ${c4x} ${c4y} ${bx} ${by} Z`;
  }

  // ── Leaves: 5 fanning upward from meeting point ───────────────────
  const leaves = [
    { angle: -36, len: 155 * s, w: 46 * s },
    { angle: -18, len: 180 * s, w: 55 * s },
    { angle: 0,   len: 198 * s, w: 58 * s },
    { angle: 18,  len: 180 * s, w: 55 * s },
    { angle: 36,  len: 155 * s, w: 46 * s },
  ];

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
        <filter id="ubuntu-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* ── Faint outer reference circle ──────────────────────────── */}
      <circle
        cx={cx} cy={cy} r={size * 0.45}
        stroke="currentColor" strokeWidth="0.75"
        strokeDasharray="2 10" opacity="0.16"
      />

      {/* ── Left arm — rises from lower-left, sweeps inward to meet ── */}
      <path
        d={`M ${55*s} ${455*s}
            C ${30*s}  ${355*s}
              ${110*s} ${280*s}
              ${mx - 10*s} ${my}`}
        stroke="currentColor"
        strokeWidth={7 * s}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.80"
      />

      {/* ── Right arm — mirror ─────────────────────────────────────── */}
      <path
        d={`M ${425*s} ${455*s}
            C ${450*s} ${355*s}
              ${370*s} ${280*s}
              ${mx + 10*s} ${my}`}
        stroke="currentColor"
        strokeWidth={7 * s}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.80"
      />

      {/* ── Small "hand" arc where the two arms nearly touch ─────── */}
      <path
        d={`M ${mx - 28*s} ${my - 4*s}
            Q ${mx} ${my + 16*s}
              ${mx + 28*s} ${my - 4*s}`}
        stroke="currentColor"
        strokeWidth={3.5 * s}
        strokeLinecap="round"
        opacity="0.50"
      />

      {/* ── Leaves fanning upward from the meeting point ─────────── */}
      {leaves.map(({ angle, len, w }, i) => (
        <path
          key={i}
          d={leaf(mx, my, angle, len, w)}
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth={2.5 * s}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity="0.75"
        />
      ))}

      {/* ── Centre meeting dot — glowing point of convergence ─────── */}
      <circle
        cx={mx} cy={my} r={6 * s}
        fill="currentColor" opacity="0.95"
        filter="url(#ubuntu-glow)"
      />

      {/* ── Leaf tip dots — each leaf's reach ─────────────────────── */}
      {leaves.map(({ angle, len }, i) => {
        const θ = (angle - 90) * (Math.PI / 180);
        return (
          <circle
            key={`tip-${i}`}
            cx={mx + len * Math.cos(θ)}
            cy={my + len * Math.sin(θ)}
            r={3.5 * s}
            fill="currentColor"
            opacity="0.45"
          />
        );
      })}
    </svg>
  );
}
