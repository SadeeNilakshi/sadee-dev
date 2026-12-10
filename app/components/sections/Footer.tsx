"use client";

import { useEffect, useRef, useState } from "react";
import { FaWhatsapp, FaEnvelope } from "react-icons/fa";
import { ArrowUp, Check } from "lucide-react";
import type { CSSProperties } from "react";
import Reveal from "../motion/Reveal";
import Ambient from "../motion/Ambient";
import InfinityMark from "../motion/InfinityMark";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

const EMAIL = "sadeeshanilakshi25@gmail.com";

export default function Footer() {
  // "copied": in the clipboard; "selected": the browser refused, the text is selected instead
  const [copy, setCopy] = useState<"idle" | "copied" | "selected">("idle");
  const copied = copy === "copied";
  const emailText = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Copy the address; if the browser refuses, select it so it can be copied by hand.
  const copyEmail = async () => {
    let result: "copied" | "selected" = "copied";
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      result = "selected";
      const el = emailText.current;
      const sel = window.getSelection();
      if (el && sel) {
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    setCopy(result);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopy("idle"), result === "copied" ? 2200 : 4000);
  };

  // Back to the top with the site's own glide (the navbar drives it and keeps "Home"
  // highlighted on the way); an instant jump under reduced motion.
  const toTop = () => {
    if (prefersReducedMotion()) {
      const root = document.documentElement;
      root.style.scrollBehavior = "auto"; // the site's global smooth scrolling would still animate
      window.scrollTo(0, 0);
      root.style.scrollBehavior = "";
    } else {
      window.dispatchEvent(new CustomEvent("sx:goto", { detail: "hero" }));
    }
    document.querySelector<HTMLElement>("#main")?.focus({ preventScroll: true });
  };

  return (
    <footer
      id="footer"
      className="sx-foot relative w-full overflow-hidden bg-black/60 backdrop-blur-md border-t border-white/10 text-white px-4 sm:px-6 pt-12 pb-10"
    >
      {/* the site's ∞, drawn in when the footer arrives, with a light that keeps running it */}
      <Ambient className="flex justify-center">
        <Reveal variant="draw" className="sx-foot-mark">
          <InfinityMark />
        </Reveal>
      </Ambient>

      <div className="relative max-w-6xl mx-auto mt-6 flex flex-col items-center gap-6">
        {/* TEXT */}
        <Reveal as="p" className="text-center text-sm sm:text-lg font-lato text-white/80 max-w-xl">
          Crafted with code, creativity, and a dash of curiosity — thanks for
          visiting!
        </Reveal>

        {/* CONTACT INFO */}
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-10 w-full sm:w-auto">
          {/* WhatsApp */}
          <a
            href="https://wa.me/94743528374"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 flex items-center justify-center text-[#00E586]
                            transition-shadow duration-300 group-hover:shadow-[0_0_14px_rgba(0,229,134,0.55)]">
              <FaWhatsapp className="text-sm sm:text-base" />
            </div>

            <span className="text-xs sm:text-sm text-[#00E586] underline-offset-4 group-hover:underline">
              Contact on WhatsApp
            </span>
          </a>

          {/* Email — click to copy */}
          <button
            type="button"
            onClick={copyEmail}
            aria-label={`Copy email address ${EMAIL}`}
            className="group flex items-center gap-3 min-w-0 rounded-full text-left
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-black/60 flex items-center justify-center text-[#00E586]
                             transition-shadow duration-300 group-hover:shadow-[0_0_14px_rgba(0,229,134,0.55)]">
              {copied ? <Check size={15} /> : <FaEnvelope className="text-sm sm:text-base" />}
            </span>
            <span className="flex flex-col min-w-0">
              <span ref={emailText} className="text-xs sm:text-sm text-white truncate max-w-[220px] sm:max-w-none">
                {EMAIL}
              </span>
              <span className={`text-[10px] sm:text-xs transition-colors ${copy !== "idle" ? "text-[#00E586]" : "text-white/45 group-hover:text-white/70"}`}>
                {copy === "copied" ? "Copied ✓" : copy === "selected" ? "Selected — press Ctrl/⌘+C" : "Click to copy"}
              </span>
            </span>
          </button>
          {/* announces the result to screen readers */}
          <span className="sr-only" role="status" aria-live="polite">
            {copy === "copied" ? "Email address copied" : copy === "selected" ? "Email address selected, press Control C to copy" : ""}
          </span>
        </div>

        {/* DIVIDER */}
        <div className="w-full max-w-md border-t border-white/30" />

        {/* FOOTER BOTTOM */}
        <div className="text-[10px] sm:text-xs text-white/70 flex flex-wrap justify-center items-center gap-1 text-center">
          <span>Copyright ©</span>
          <strong className="text-white font-semibold">Sadeesha.dev</strong>
          <span>All Rights Reserved.</span>
        </div>

        {/* Back to top: the emerald ring completes as the footer arrives (end of page) */}
        <Reveal variant="draw" className="sx-totop-wrap">
          <button
            type="button"
            onClick={toTop}
            aria-label="Back to top"
            className="sx-totop group relative w-12 h-12 rounded-full flex items-center justify-center text-white/80
                       bg-white/5 border border-white/10 transition-colors hover:text-[#00E586]
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70"
          >
            <svg aria-hidden viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
              <circle cx="24" cy="24" r="22" fill="none" stroke="#00E586" strokeWidth="1.5" strokeLinecap="round" pathLength={100} className="sx-totop-ring" />
            </svg>
            <ArrowUp size={18} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
          </button>
        </Reveal>
      </div>

      {/* signature: the outlined wordmark rises letter by letter */}
      <Reveal as="p" variant="draw" className="sx-foot-word">
        <span className="sr-only">Sadeesha.dev</span>
        <span aria-hidden>
          {Array.from("Sadeesha.dev").map((ch, i) => (
            <span key={i} className="sx-fw">
              <span className={i >= 8 ? "sx-fw-tld" : undefined} style={{ "--i": i } as CSSProperties}>
                {ch}
              </span>
            </span>
          ))}
        </span>
      </Reveal>
    </footer>
  );
}
