/**
 * The site's recurring motif: a small ∞ drawn from the same lemniscate as the skills
 * loop. Decorative (aria-hidden). `.sx-mark-line` carries pathLength=1, so CSS can draw
 * it in with stroke-dashoffset 1 → 0.
 */
const W = 48;
const H = 22;

function lemniscateD(steps = 96) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 + Math.PI / 2; // start (and end) at the crossing
    const s = Math.sin(t);
    const c = Math.cos(t);
    const k = 1 + s * s;
    const x = W / 2 + (c / k) * (W / 2 - 3);
    const y = H / 2 + ((s * c) / k) * (H / 2 - 3) * 2.6;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d + "Z";
}

const D = lemniscateD();

export default function InfinityMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className={`sx-mark ${className}`} fill="none">
      <path d={D} className="sx-mark-track" />
      <path d={D} className="sx-mark-line" pathLength={1} />
    </svg>
  );
}
