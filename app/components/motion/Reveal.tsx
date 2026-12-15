"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { prefersReducedMotion } from "./useMotionPrefs";
import { whenVisitorScrolls } from "./revealGate";

type Props = {
  as?: ElementType;
  className?: string;
  /** Extra wait before this element starts, in ms (for gentle sequences). */
  delay?: number;
  /** "rise": the block fades up. "heading": a section header. "seam": a section divider.
   *  "draw": no movement; children style their own draw-in from the data-sx state (see motion.css). */
  variant?: "rise" | "heading" | "seam" | "draw";
  id?: string;
  children: ReactNode;
};

/**
 * Plays a short entrance once, the first time the element scrolls into view.
 *
 * Content is never hidden by default: the server HTML is fully visible, and the
 * hidden starting pose is applied only after the visitor starts scrolling, only to
 * an element that is about to come into view (within a quarter screen below it),
 * and never under reduced motion. Anything already on (or above) the screen simply stays as it is. An
 * unscrolled page, a printout or a full-size screenshot shows everything. If
 * JavaScript fails, nothing is hidden.
 */
export default function Reveal({ as: Tag = "div", className = "", delay = 0, variant = "rise", id, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  // The state lives in a data attribute React never renders, so re-renders can't reset it
  // and no extra render is needed: none (resting, visible) → "armed" (start pose) → "shown".
  // "settled" (see revealGate) means shown at once, without the entrance.
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;

    let approach: IntersectionObserver | null = null;
    let enter: IntersectionObserver | null = null;

    // 2) Arm: the start pose is applied only while the element is still just below the
    //    screen, then it plays as it enters (12% up from the bottom edge, unless it sits
    //    so close to the end of the page that it could never get that far).
    const arm = () => {
      const top = el.getBoundingClientRect().top;
      if (top < window.innerHeight) return; // already in (or above) view: stays as it is
      const pageEnd = document.documentElement.scrollHeight;
      const reachable = top + window.scrollY < pageEnd - window.innerHeight * 0.12;

      el.dataset.sx = "armed";
      enter = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          enter?.disconnect();
          if (el.dataset.sx === "armed") el.dataset.sx = "shown";
        },
        { rootMargin: reachable ? "0px 0px -12% 0px" : "0px" }
      );
      enter.observe(el);
    };

    // 1) Approach: after the visitor's first scroll, wait until the element comes within
    //    a quarter screen below the fold. Until then it keeps its normal, visible style,
    //    so the page is complete everywhere except that short band.
    const stop = whenVisitorScrolls(() => {
      approach = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          approach?.disconnect();
          arm();
        },
        { rootMargin: "0px 0px 25% 0px" }
      );
      approach.observe(el);
    });

    return () => {
      stop();
      approach?.disconnect();
      enter?.disconnect();
      if (el.dataset.sx === "armed") delete el.dataset.sx; // never leave content hidden
    };
  }, []);

  const style = delay ? ({ "--sx-delay": `${delay}ms` } as CSSProperties) : undefined;

  return (
    <Tag
      ref={ref}
      id={id}
      className={`sx-reveal sx-reveal-${variant} ${className}`}
      style={style}
    >
      {children}
    </Tag>
  );
}
