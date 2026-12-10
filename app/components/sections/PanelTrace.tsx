"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

/**
 * Entrance for the (protected) Communication panel, drawn *around* it, never on it:
 * when the panel first comes into view, an emerald pen stroke traces its outline,
 * anchors click in at the start, and the light fades away — leaving the panel exactly
 * as designed. The panel, its markup and its parents are untouched: this overlay is a
 * sibling that measures the panel (the element just before it) and sits over its
 * edge. Once per visit; nothing under reduced motion.
 */
export default function PanelTrace() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ l: number; t: number; w: number; h: number } | null>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const panel = el?.previousElementSibling as HTMLElement | null;
    if (!el || !panel || prefersReducedMotion()) return;
    const measure = () => setBox({ l: panel.offsetLeft, t: panel.offsetTop, w: panel.offsetWidth, h: panel.offsetHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(panel);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[entries.length - 1].isIntersecting) return;
        io.disconnect();
        measure();
        setPlay(true);
      },
      { rootMargin: "0px 0px -18% 0px" }
    );
    io.observe(panel);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="sx-trace" data-play={play && box ? "" : undefined}
      style={box ? { left: box.l, top: box.t, width: box.w, height: box.h } : undefined}
      onAnimationEnd={(e) => {
        if (e.animationName === "sx-trace-fade") setPlay(false);
      }}
    >
      {play && box && (
        <svg viewBox={`0 0 ${box.w} ${box.h}`}>
          <rect x="0.5" y="0.5" width={box.w - 1} height={box.h - 1} rx="32" pathLength={1} />
        </svg>
      )}
    </div>
  );
}
