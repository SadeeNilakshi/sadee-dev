"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

import HeroClient from "../hero/HeroClient";
import Services from "../sections/Services";
import About from "../sections/AboutClient";
import Stacks from "../sections/Stacks";
import SkillsLoop from "../skills/SkillsLoop";
import Contact from "../sections/Contact";
import Footer from "../sections/Footer";
import Reveal from "../motion/Reveal";
import InfinityMark from "../motion/InfinityMark";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

/** A faint divider between two sections: a small ∞ draws itself at its centre and an
 *  emerald light runs out from it, once. */
function Seam() {
  return (
    <Reveal variant="seam" className="sx-seam">
      <span />
      <InfinityMark className="sx-seam-mark" />
    </Reveal>
  );
}

gsap.registerPlugin(ScrollTrigger);
type Props = {
  heroData: {
    projects: number;
    experience: number;
    cv: string | null;
  };
  projects: ReactNode;
};


export default function ScrollLayout({ heroData, projects }: Props) {
  const heroRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const horizonRef = useRef<HTMLSpanElement>(null);

  // A sticky element taller than the screen never shows its bottom. When the hero
  // is taller (phones), stick it with a negative top so it scrolls fully into view
  // first and only then holds still while the content sheet slides over it.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const fit = () => {
      const overflow = hero.offsetHeight - window.innerHeight;
      hero.style.top = overflow > 0 ? `${-overflow}px` : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(hero);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    if (!heroRef.current || !sheetRef.current) return;

    gsap.to(heroRef.current, {
      scale: 0.92,
      y: -80,
      opacity: 0.6,
      scrollTrigger: {
        trigger: sheetRef.current,
        start: "top bottom",
        end: "top top",
        scrub: true,
      },
    });
  }, []);

  // The sheet's emerald horizon brightens and widens from the centre as the
  // sheet rises (same scroll range as the hero hand-off above). Reduced motion:
  // it simply rests fully lit.
  useEffect(() => {
    const horizon = horizonRef.current;
    if (!horizon || !sheetRef.current || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      horizon,
      { scaleX: 0.2, opacity: 0.25 },
      {
        scaleX: 1,
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: sheetRef.current, start: "top bottom", end: "top 35%", scrub: true },
      }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      {/* 🔥 HERO — STICKY BACKGROUND (min-h: phones may need more than one screen) */}
      <section
        ref={heroRef}
        className="sticky top-0 min-h-screen w-screen z-10"
        id="hero"
      >
        <HeroClient
          projects={heroData.projects}
          experience={heroData.experience}
          cv={heroData.cv}
        />
      </section>

      {/* 🧩 CONTENT SHEET — FLOATS OVER HERO */}
      <section
  ref={sheetRef}
  className="
  relative z-20 bg-[#0F0E16]
  rounded-t-[48px]
  -mt-15 pt-8
  shadow-[0_-8px_20px_rgba(0,0,0,0.35)]
"
>
  <span ref={horizonRef} aria-hidden className="sx-horizon" />

  {/* Each section carries its own id inside its component; these wrappers
      used to repeat them, which put every id on the page twice.
      Seams mark the section boundaries; there is none after Stacks, whose own
      divider already closes it. */}
  <section>
    <Services />
  </section>

  <Seam />

  <section>
    <About />
  </section>

  <Seam />

  {/* Design ∞ Code: her skills on an infinity loop (or as a list) */}
  <section>
    <SkillsLoop />
  </section>

  <Seam />

  <section>
    <Stacks />
  </section>

  <section>
    {projects}
  </section>

  <Seam />

  <section>
    <Contact />
  </section>

  <section>
    <Footer />
  </section>

</section>
    </main>
  );
}
