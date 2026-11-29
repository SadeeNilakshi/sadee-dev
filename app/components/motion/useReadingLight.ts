"use client";

import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "./useMotionPrefs";

/**
 * "Reading light": each `.sx-read` element inside `ref` brightens as it reaches
 * eye level. Writes --sx-read (0…1) per element; motion.css maps it to opacity.
 * 0 while the element's middle is at the bottom of the screen, 1 once it has
 * risen to ~62% of the screen height, and it stays lit above that.
 *
 * Without JavaScript, or under reduced motion, the variable is never set and the
 * text is simply fully visible. Only listens while the block is near the screen.
 */
export function useReadingLight(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const lines = Array.from(root.querySelectorAll<HTMLElement>(".sx-read"));
    if (!lines.length) return;

    let frame = 0;
    let near = false;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (const el of lines) {
        const r = el.getBoundingClientRect();
        const middle = r.top + r.height / 2;
        const lit = Math.min(1, Math.max(0, (vh - middle) / (vh * 0.38)));
        el.style.setProperty("--sx-read", lit.toFixed(3));
      }
    };
    const onScroll = () => {
      if (near && !frame) frame = requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1].isIntersecting;
        if (near) onScroll();
      },
      { rootMargin: "100% 0px 100% 0px" } // within one screen of the viewport
    );
    io.observe(root);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      lines.forEach((el) => el.style.removeProperty("--sx-read"));
    };
  }, [ref]);
}
