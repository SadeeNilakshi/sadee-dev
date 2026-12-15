import type { CSSProperties } from "react";

/**
 * Small live illustrations for the two core Services tiles (decorative, aria-hidden).
 * Pure SVG + CSS (flow.css, .sx-art-*):
 *
 *  - "design": a wireframe artboard. When the tile is revealed it resolves from grey
 *    wireframe blocks into a styled layout; on hover / focus the layout re-arranges
 *    (image and copy swap sides, the button grows) and a pointer clicks the button —
 *    a design iteration in miniature.
 *  - "frontend": an editor and a browser. On reveal the code lines type themselves in
 *    and the preview builds block by block; on hover / focus a new line is typed and
 *    the preview updates to match.
 *
 * Everything has a finished resting state (no JavaScript, reduced motion).
 */
export default function ServiceArt({ kind }: { kind: "design" | "frontend" }) {
  if (kind === "design") {
    return (
      <svg aria-hidden viewBox="0 0 168 112" className="sx-art sx-art-design" fill="none">
        {/* artboard */}
        <rect className="sx-art-board" x="1" y="1" width="166" height="110" rx="10" />
        <text className="sx-art-label" x="8" y="-4">Frame 1440</text>
        {/* header */}
        <rect className="sx-art-b sx-art-head" x="10" y="10" width="148" height="10" rx="3" />
        <rect className="sx-art-dot" x="14" y="13" width="4" height="4" rx="1" />
        {/* image block (moves right on hover) */}
        <g className="sx-art-img">
          <rect className="sx-art-b sx-art-media" x="10" y="28" width="70" height="52" rx="5" />
          <path className="sx-art-mount" d="M18 72l14-16 10 11 8-7 16 12" />
          <circle className="sx-art-sun" cx="62" cy="42" r="4" />
        </g>
        {/* copy (moves left on hover) */}
        <g className="sx-art-copy">
          <rect className="sx-art-b sx-art-l1" x="90" y="30" width="62" height="7" rx="3" />
          <rect className="sx-art-b sx-art-l2" x="90" y="42" width="54" height="5" rx="2.5" />
          <rect className="sx-art-b sx-art-l3" x="90" y="52" width="46" height="5" rx="2.5" />
        </g>
        {/* button (grows on hover) */}
        <rect className="sx-art-b sx-art-btn" x="90" y="66" width="38" height="14" rx="7" />
        {/* footer cards */}
        <rect className="sx-art-b sx-art-c1" x="10" y="88" width="44" height="14" rx="4" />
        <rect className="sx-art-b sx-art-c2" x="62" y="88" width="44" height="14" rx="4" />
        <rect className="sx-art-b sx-art-c3" x="114" y="88" width="44" height="14" rx="4" />
        {/* pointer */}
        <g className="sx-art-cursor">
          <path d="M0 0l0 13 3.6-3.4 2.6 6 2.4-1.1-2.6-5.8 5-.4z" />
        </g>
      </svg>
    );
  }

  return (
    <svg aria-hidden viewBox="0 0 168 112" className="sx-art sx-art-frontend" fill="none">
      {/* editor */}
      <rect className="sx-art-board" x="1" y="1" width="86" height="110" rx="10" />
      <circle className="sx-art-win" cx="10" cy="9" r="2" />
      <circle className="sx-art-win" cx="17" cy="9" r="2" />
      <circle className="sx-art-win" cx="24" cy="9" r="2" />
      {[
        [10, 22, 34, "k"],
        [16, 31, 48, "s"],
        [16, 40, 30, "v"],
        [22, 49, 42, "s"],
        [22, 58, 26, "v"],
        [16, 67, 38, "s"],
        [10, 76, 20, "k"],
        [10, 88, 44, "n"],
      ].map(([x, y, w, tone], i) => (
        <rect
          key={i}
          className={`sx-art-code sx-art-code-${tone}${i === 7 ? " sx-art-code-new" : ""}`}
          x={x as number}
          y={y as number}
          width={w as number}
          height="4"
          rx="2"
          style={{ "--i": i } as CSSProperties}
        />
      ))}
      <rect className="sx-art-caret" x="56" y="87" width="1.6" height="6" rx="0.8" />
      {/* arrow */}
      <path className="sx-art-arrow" d="M92 56h10m-3.5-3.5L102 56l-3.5 3.5" />
      {/* browser preview */}
      <rect className="sx-art-board" x="108" y="1" width="59" height="110" rx="10" />
      <rect className="sx-art-bar" x="108" y="1" width="59" height="14" rx="10" />
      <rect className="sx-art-pv sx-art-pv1" x="115" y="22" width="45" height="22" rx="4" style={{ "--i": 0 } as CSSProperties} />
      <rect className="sx-art-pv sx-art-pv2" x="115" y="50" width="30" height="5" rx="2.5" style={{ "--i": 1 } as CSSProperties} />
      <rect className="sx-art-pv sx-art-pv3" x="115" y="60" width="38" height="4" rx="2" style={{ "--i": 2 } as CSSProperties} />
      <rect className="sx-art-pv sx-art-pv4" x="115" y="72" width="22" height="9" rx="4.5" style={{ "--i": 3 } as CSSProperties} />
      <rect className="sx-art-pv sx-art-pv5" x="115" y="88" width="45" height="14" rx="4" style={{ "--i": 4 } as CSSProperties} />
    </svg>
  );
}
