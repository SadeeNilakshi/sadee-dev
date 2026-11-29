"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

import HeroClient from "../hero/HeroClient";
import Services from "../sections/Services";
import About from "../sections/AboutClient";
import Stacks from "../sections/Stacks";
import Contact from "../sections/Contact";
import Footer from "../sections/Footer";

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

  return (
    <main id="main">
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

  {/* Each section carries its own id inside its component; these wrappers
      used to repeat them, which put every id on the page twice. */}
  <section>
    <Services />
  </section>

  <section>
    <About />
  </section>

  <section>
    <Stacks />
  </section>

  <section>
    {projects}
  </section>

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
