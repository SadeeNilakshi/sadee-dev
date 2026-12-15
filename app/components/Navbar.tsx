"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { prefersReducedMotion } from "./motion/useMotionPrefs";
import InfinityMark from "./motion/InfinityMark";

gsap.registerPlugin(ScrollToPlugin);

const navLinks = [
  { name: "Home", href: "#hero" },
  { name: "Services", href: "#services" },
  { name: "About", href: "#about" },
  { name: "Skills", href: "#skills" },
  { name: "Stacks", href: "#stacks" },
  { name: "Projects", href: "#projects" },
  { name: "Contact", href: "#contact" },
];
const ids = navLinks.map((l) => l.href.slice(1));

/** The section being read: the last one whose top has passed a line 40% down the
 *  screen. The hero is sticky (always "on screen"), so it is the fallback, never a
 *  candidate. Looked up on every call: sections stream in after the navbar mounts. */
function sectionInView() {
  const line = window.innerHeight * 0.4;
  let current = "hero";
  for (const id of ids.slice(1)) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= line) current = id;
  }
  return current;
}

/** Where a section's link should land: just under the floating nav. */
function targetY(id: string) {
  if (id === "hero") return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  // desktop: the centred pill sits above the section padding; phones: clear the round menu button
  const offset = window.innerWidth >= 768 ? 24 : 56;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("hero");

  const progressLine = useRef<HTMLSpanElement>(null);
  const progressRing = useRef<SVGCircleElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  // While a nav click is scrolling the page, its link keeps the highlight.
  const clickLock = useRef(false);
  const pending = useRef<string | null>(null); // a link tapped in the open phone menu

  /* Scroll: nav look, reading position and page progress — batched to one frame. */
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 40);
      if (!clickLock.current) setActive(sectionInView());

      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressLine.current?.style.setProperty("transform", `scaleX(${p})`);
      progressRing.current?.style.setProperty("stroke-dashoffset", `${(1 - p) * 100}`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll(); // first reading on the next frame (e.g. after a reload mid-page)
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // The page keeps changing height while it loads (styles, images, stacks from
    // Firestore); re-read then too, or an early reading could stick until a scroll.
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const scrollToSection = useCallback((id: string) => {
    const y = targetY(id);
    if (y === null) return;
    clickLock.current = true;
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);

    const root = document.documentElement;
    const release = () => {
      root.style.scrollBehavior = "";
      clickLock.current = false;
      setActive(sectionInView());
    };
    // The site sets `scroll-behavior: smooth` globally; switch it off while we drive
    // the scroll ourselves, or every step of the tween would be smoothed again.
    root.style.scrollBehavior = "auto";

    if (prefersReducedMotion()) {
      window.scrollTo(0, y);
      release();
      return;
    }
    // Only the visitor can stop the glide (wheel, touch, keys). GSAP's autoKill also
    // fired when the page itself shifted mid-glide (images, a tab's new height, scroll
    // anchoring) and left the scroll short of the section.
    let tween: gsap.core.Tween | null = null;
    const stopOn = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    const done = () => {
      stopOn.forEach((t) => window.removeEventListener(t, cancel));
      release();
    };
    const cancel = () => {
      tween?.kill();
      done();
    };
    stopOn.forEach((t) => window.addEventListener(t, cancel, { passive: true }));

    const glide = (to: number, duration: number, left: number) => {
      tween = gsap.to(window, {
        duration,
        ease: left === 2 ? "power3.inOut" : "power2.out",
        scrollTo: { y: to, autoKill: false },
        onComplete: () => {
          // the layout may have moved while gliding: finish the trip to where it is now
          const now = targetY(id);
          if (now !== null && Math.abs(window.scrollY - now) > 2) {
            if (left > 0) return glide(now, 0.4, left - 1);
            window.scrollTo(0, now); // still settling (a reveal, late images): land exactly
          }
          done();
        },
      });
    };
    const distance = Math.abs(window.scrollY - y);
    glide(y, Math.min(1.4, Math.max(0.6, distance / 2600)), 2);
  }, []);

  // Other sections can ask for the same glide (e.g. Services → "See related work").
  useEffect(() => {
    const onGoto = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (typeof id === "string") scrollToSection(id);
    };
    window.addEventListener("sx:goto", onGoto);
    return () => window.removeEventListener("sx:goto", onGoto);
  }, [scrollToSection]);

  const onLink = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    // Ctrl/⌘/middle-click keep their normal "open in new tab" behaviour.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (open) {
      // The sheet closes first; scrolling starts once it has gone (onExitComplete),
      // so the page isn't moving underneath the closing animation.
      pending.current = id;
      setActive(id);
      setOpen(false);
    } else {
      scrollToSection(id);
    }
  };

  const afterSheetClosed = () => {
    const id = pending.current;
    pending.current = null;
    if (id) scrollToSection(id);
  };

  /* Phone menu: lock the page, Escape closes, focus stays inside, returns on close. */
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const button = menuButton.current;
    sheet.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !sheet.current || !button) return;
      const items = [button, ...sheet.current.querySelectorAll<HTMLElement>("a")];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 ? 0 : i + 1;
      e.preventDefault();
      items[next].focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = before;
      if (!pending.current) button?.focus({ preventScroll: true });
    };
  }, [open]);

  // Leaving phone width with the menu open would leave the page locked.
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const close = () => mql.matches && setOpen(false);
    mql.addEventListener("change", close);
    return () => mql.removeEventListener("change", close);
  }, []);

  return (
    // reducedMotion="user": scoped to the navbar only (no global config, so the protected hero
    // icons keep their own behaviour); transform/layout motion is skipped for visitors who ask.
    <MotionConfig reducedMotion="user">
      <nav
        aria-label="Primary"
        className={`
          sx-nav-in
          fixed top-4 right-4 md:left-1/2 md:-translate-x-1/2 md:right-auto z-50
          w-fit max-w-[95vw]
          p-1 md:px-10 md:py-1
          rounded-full md:rounded-xl
          transition-[background-color,box-shadow,border-color] duration-500 ease-out
          ${
            scrolled
              ? "bg-black/60 backdrop-blur-xl border border-white/10 shadow-[0_0_30px_rgba(0,229,134,0.35)]"
              : "bg-white/5 backdrop-blur-md border border-white/10 shadow-[0_0_15px_rgba(0,229,134,0.15)]"
          }
        `}
      >
        <div
          className={`max-w-7xl mx-auto md:px-4 flex items-center justify-between gap-6 transition-[padding] duration-500 ease-out ${
            scrolled ? "md:py-3" : "md:py-4"
          }`}
        >
          {/* Desktop links */}
          <ul className="hidden md:flex gap-7 lg:gap-8">
            {navLinks.map((link) => {
              const id = link.href.slice(1);
              const isActive = active === id;
              return (
                <li key={link.name} className="relative isolate">
                  <a
                    href={link.href}
                    onClick={(e) => onLink(e, id)}
                    aria-current={isActive ? "location" : undefined}
                    className={`group relative block rounded-md transition-colors duration-300
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent
                      ${isActive ? "text-white" : "text-white/60 hover:text-white"}`}
                  >
                    {link.name}
                    {/* hover hint for the links that aren't active */}
                    {!isActive && (
                      <span
                        aria-hidden
                        className="absolute left-0 -bottom-1 h-[2px] w-full origin-left scale-x-0 bg-white/30 transition-transform duration-300 group-hover:scale-x-100"
                      />
                    )}
                  </a>
                  {/* the active link sits on a soft emerald lens, and its underline (a pen
                      stroke with an anchor at each end) glides from link to link with it */}
                  {isActive && (
                    <motion.span
                      layoutId="sx-nav-lens"
                      aria-hidden
                      className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 -z-10 rounded-lg bg-[#00E586]/[0.07] shadow-[inset_0_0_0_1px_rgba(0,229,134,0.16)]"
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="sx-nav-underline"
                      aria-hidden
                      className="sx-nav-ink pointer-events-none absolute left-0 -bottom-1 h-[2px] w-full rounded-full bg-[#00E586] shadow-[0_0_10px_rgba(0,229,134,0.7)]"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                </li>
              );
            })}
          </ul>

          {/* Phone menu button, ringed by the page progress */}
          <button
            ref={menuButton}
            type="button"
            className="md:hidden relative w-11 h-11 rounded-full flex items-center justify-center text-white
                       transition-colors hover:bg-white/10 active:scale-95
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="sx-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <svg aria-hidden viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
              <circle cx="22" cy="22" r="20" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
              <circle
                ref={progressRing}
                cx="22"
                cy="22"
                r="20"
                fill="none"
                stroke="#00E586"
                strokeWidth="1.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset="100"
                className="drop-shadow-[0_0_4px_rgba(0,229,134,0.8)]"
              />
            </svg>
            <AnimatePresence initial={false} mode="wait">
              <motion.span
                key={open ? "close" : "menu"}
                initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                transition={{ duration: 0.18 }}
                className="flex"
              >
                {open ? <X size={20} /> : <Menu size={20} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>

        {/* Desktop page progress, along the bottom edge of the pill */}
        <span aria-hidden className="pointer-events-none absolute inset-x-6 bottom-0 hidden h-px overflow-hidden md:block">
          <span
            ref={progressLine}
            className="block h-full w-full origin-left bg-gradient-to-r from-[#00E586]/0 via-[#00E586] to-[#00FFD1] opacity-70"
            style={{ transform: "scaleX(0)" }}
          />
        </span>
      </nav>

      {/* Phone menu sheet. Outside <nav>: its backdrop blur would otherwise become
          the containing block of these fixed layers. */}
      <AnimatePresence onExitComplete={afterSheetClosed}>
        {open && (
          <>
            <motion.div
              key="sx-menu-backdrop"
              aria-hidden
              className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              key="sx-menu-sheet"
              id="sx-mobile-menu"
              ref={sheet}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              className="md:hidden fixed inset-x-4 top-[76px] z-50 origin-top-right overflow-hidden rounded-3xl p-3
                         bg-[#0F0E16]/95 backdrop-blur-xl border border-white/10
                         shadow-[0_24px_60px_rgba(0,0,0,0.6),0_0_30px_rgba(0,229,134,0.12)]"
              initial={{ opacity: 0, scale: 0.92, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <InfinityMark className="sx-sheet-mark" />
              <ul className="relative flex flex-col">
                {navLinks.map((link, i) => {
                  const id = link.href.slice(1);
                  const isActive = active === id;
                  return (
                    <motion.li
                      key={link.name}
                      initial={{ opacity: 0, x: 18, filter: "blur(2px)" }}
                      animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                      transition={{ delay: 0.06 + i * 0.045, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <a
                        href={link.href}
                        onClick={(e) => onLink(e, id)}
                        aria-current={isActive ? "location" : undefined}
                        className={`flex items-center justify-between rounded-2xl px-4 py-3 text-lg font-lato transition-colors
                          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70
                          ${isActive ? "text-[#00E586] bg-[#00E586]/[0.07]" : "text-white/75 hover:text-white hover:bg-white/5"}`}
                      >
                        <span className="flex items-baseline gap-3">
                          {/* position in the page (the sections' order) */}
                          <span aria-hidden className={`font-mono text-xs tabular-nums ${isActive ? "text-[#00E586]" : "text-white/30"}`}>
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          {link.name}
                        </span>
                        {isActive && <span aria-hidden className="sx-sheet-anchor" />}
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
