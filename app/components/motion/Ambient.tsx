"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

type Props = { as?: ElementType; className?: string; children: ReactNode };

/**
 * A wrapper for looping (ambient) decoration: while it is off screen it carries
 * data-sx-idle, and flow.css pauses its CSS animations, so nothing keeps running
 * where nobody can see it.
 */
export default function Ambient({ as: Tag = "div", className = "", children }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries[entries.length - 1].isIntersecting;
        if (on) delete el.dataset.sxIdle;
        else el.dataset.sxIdle = "true";
      },
      { rootMargin: "80px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
