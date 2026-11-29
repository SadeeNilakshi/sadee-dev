"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

// The hero's original particle settings: 20 emerald dots, radius 2, opacity 0.5, slow drift.
const COUNT = 20;
const RADIUS = 2;
const SPEED = 0.3; // px per 60fps frame
const FILL = "rgba(0, 229, 134, 0.5)";

/**
 * Lightweight replacement for the hero's tsparticles layer: a single canvas that
 * stays inside the hero (the old one rendered as a fixed full-window layer).
 * Pauses when the hero is covered by the content sheet or the tab is hidden, and
 * draws one still frame under reduced motion. Decorative only.
 */
export default function DotField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = prefersReducedMotion();
    const seeds = Array.from({ length: COUNT }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * Math.PI * 2 }));
    let dots: { x: number; y: number; vx: number; vy: number }[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = FILL;
      for (const d of dots) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // offsetWidth/Height: layout size, unaffected by the hero's scroll scale-down
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.offsetWidth;
      h = canvas.offsetHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!dots.length) {
        dots = seeds.map((s) => ({ x: s.x * w, y: s.y * h, vx: Math.cos(s.a) * SPEED, vy: Math.sin(s.a) * SPEED }));
      }
      draw();
    };

    const step = (t: number) => {
      const k = last ? Math.min((t - last) / 16.67, 3) : 1;
      last = t;
      for (const d of dots) {
        d.x += d.vx * k;
        d.y += d.vy * k;
        if (d.x < -RADIUS) d.x = w + RADIUS;
        else if (d.x > w + RADIUS) d.x = -RADIUS;
        if (d.y < -RADIUS) d.y = h + RADIUS;
        else if (d.y > h + RADIUS) d.y = -RADIUS;
      }
      draw();
      raf = requestAnimationFrame(step);
    };

    // The hero is sticky; once the sheet has slid over it, nothing is visible.
    const covered = () => window.scrollY > canvas.offsetHeight * 1.1;
    const sync = () => {
      const run = !still && !document.hidden && !covered();
      if (run && !raf) {
        last = 0;
        raf = requestAnimationFrame(step);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    resize();
    sync();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener("scroll", sync, { passive: true });
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
}
