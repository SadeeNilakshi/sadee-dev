"use client";

import { useEffect, type RefObject } from "react";
import { FINE_POINTER, prefersReducedMotion } from "../motion/useMotionPrefs";

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * Pointer light for the hero. Writes four CSS variables on the hero element, eased
 * toward the pointer (one animation frame at a time, stopping once settled):
 *   --sx-dx / --sx-dy  offset (px) of the spotlight from its resting spot
 *   --sx-nx / --sx-ny  pointer position across the hero, -1…1 (portrait tilt)
 *   --sx-ang           direction from the portrait to the pointer (rim light)
 * Mouse/trackpad only, never under reduced motion, idle while the content sheet
 * covers the hero. Without it the variables stay unset and everything rests.
 */
export function useHeroPointer(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hero = ref.current;
    if (!hero || prefersReducedMotion() || !window.matchMedia(FINE_POINTER).matches) return;
    const spot = hero.querySelector<HTMLElement>(".sx-hero-spot");

    // the spotlight's resting centre, in the hero's own (unscaled) pixels
    const home = () => ({
      x: spot ? spot.offsetLeft + spot.offsetWidth / 2 : hero.offsetWidth * 0.3,
      y: spot ? spot.offsetTop + spot.offsetHeight / 2 : hero.offsetHeight * 0.45,
    });

    const REST_ANG = -40; // the rim light rests at the top left
    const cur = { dx: 0, dy: 0, nx: 0, ny: 0, ang: REST_ANG };
    let target = { ...cur };
    let raf = 0;

    const apply = () => {
      hero.style.setProperty("--sx-dx", `${cur.dx.toFixed(1)}px`);
      hero.style.setProperty("--sx-dy", `${cur.dy.toFixed(1)}px`);
      hero.style.setProperty("--sx-nx", cur.nx.toFixed(4));
      hero.style.setProperty("--sx-ny", cur.ny.toFixed(4));
      hero.style.setProperty("--sx-ang", `${cur.ang.toFixed(1)}deg`);
    };

    const tick = () => {
      let moving = false;
      for (const k of ["dx", "dy", "nx", "ny"] as const) {
        const d = target[k] - cur[k];
        cur[k] += d * 0.1;
        if (Math.abs(d) > (k === "dx" || k === "dy" ? 0.4 : 0.001)) moving = true;
      }
      // angles take the short way round
      const da = ((((target.ang - cur.ang) % 360) + 540) % 360) - 180;
      cur.ang += da * 0.12;
      if (Math.abs(da) > 0.2) moving = true;
      apply();
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (window.scrollY > hero.offsetHeight) return; // the sheet covers the hero
      // the hero is scaled while the sheet rises; measure in its unscaled pixels
      const r = hero.getBoundingClientRect();
      const scale = r.width / hero.offsetWidth || 1;
      const x = (e.clientX - r.left) / scale;
      const y = (e.clientY - r.top) / scale;
      const h = home();
      const lens = hero.querySelector<HTMLElement>(".sx-lens")?.getBoundingClientRect();
      const ang = lens
        ? (Math.atan2(e.clientY - (lens.top + lens.height / 2), e.clientX - (lens.left + lens.width / 2)) * 180) / Math.PI
        : REST_ANG;
      target = {
        dx: x - h.x,
        dy: y - h.y,
        nx: clamp((x / hero.offsetWidth) * 2 - 1),
        ny: clamp((y / hero.offsetHeight) * 2 - 1),
        ang,
      };
      kick();
    };
    const onLeave = () => {
      target = { dx: 0, dy: 0, nx: 0, ny: 0, ang: REST_ANG };
      kick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      for (const v of ["--sx-dx", "--sx-dy", "--sx-nx", "--sx-ny", "--sx-ang"]) hero.style.removeProperty(v);
    };
  }, [ref]);
}
