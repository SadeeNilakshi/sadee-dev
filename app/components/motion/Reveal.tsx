"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { prefersReducedMotion } from "./useMotionPrefs";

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
 * hidden starting pose is applied only after hydration, only to elements that are
 * still below the screen, and never under reduced motion. Anything already on (or
 * above) the screen simply stays as it is. If JavaScript fails, nothing is hidden.
 */
export default function Reveal({ as: Tag = "div", className = "", delay = 0, variant = "rise", id, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  // The state lives in a data attribute React never renders, so re-renders can't reset it
  // and no extra render is needed: none (resting, visible) → "armed" (start pose) → "shown".
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    const top = el.getBoundingClientRect().top;
    if (top < window.innerHeight) return; // already in (or above) view

    // Reveal a little after the element enters (12% up from the bottom edge), unless
    // it sits so close to the end of the page that it could never get that far.
    const pageEnd = document.documentElement.scrollHeight;
    const reachable = top + window.scrollY < pageEnd - window.innerHeight * 0.12;
    const rootMargin = reachable ? "0px 0px -12% 0px" : "0px";

    el.dataset.sx = "armed";
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        el.dataset.sx = "shown";
      },
      { rootMargin }
    );
    io.observe(el);
    return () => {
      io.disconnect();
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
