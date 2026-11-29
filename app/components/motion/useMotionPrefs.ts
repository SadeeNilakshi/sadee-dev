"use client";

import { useSyncExternalStore } from "react";

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const FINE_POINTER = "(hover: hover) and (pointer: fine)";

// One stable subscribe function per query (useSyncExternalStore resubscribes when it changes).
const subscribers = new Map<string, (onChange: () => void) => () => void>();
function subscribeTo(query: string) {
  let fn = subscribers.get(query);
  if (!fn) {
    fn = (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    };
    subscribers.set(query, fn);
  }
  return fn;
}

/** A media query that is safe during hydration: false on the server and the first
 *  client render, then the real value (and live updates). */
function useMediaQuery(query: string) {
  return useSyncExternalStore(subscribeTo(query), () => window.matchMedia(query).matches, () => false);
}

/** The visitor asked the system for less motion. */
export function useReducedMotion() {
  return useMediaQuery(REDUCED_MOTION);
}

/** A mouse or trackpad (hover-capable, precise): pointer effects only run here. */
export function useFinePointer() {
  return useMediaQuery(FINE_POINTER);
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;
