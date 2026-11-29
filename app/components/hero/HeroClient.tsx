"use client";
export const dynamic = "force-dynamic";
import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import gsap from "gsap";
import { motion, Variants } from "framer-motion";
import DotField from "./DotField";
import { useHeroPointer } from "./useHeroPointer";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

// Entrance delay for the CSS first-paint animations (motion.css: .sx-hero-in / .sx-hero-line)
const delay = (ms: number) => ({ "--sx-delay": `${ms}ms` }) as CSSProperties;

type Props = {
  projects: number;
  experience: number;
  cv: string | null;
};

export default function HeroClient({ projects, experience, cv }: Props) {
  const socialContainer: Variants = {
    hidden: {
      opacity: 0,
    },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 2,
      },
    },
  };

  const socialItem: Variants = {
    hidden: {
      opacity: 0,
      y: 10,
      scale: 0.8,
    },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut",
      },
    },
  };

function getDrivePreviewUrl(url: string) {
  return url.replace("/view", "/preview");
}

function getDriveDownloadUrl(previewUrl: string) {
  const match = previewUrl.match(/\/d\/([^/]+)/);
  if (!match) return previewUrl;

  return `https://drive.google.com/uc?export=download&id=${match[1]}`;
}



  const heroRef = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const projectsRef = useRef<HTMLSpanElement>(null);
  const experienceRef = useRef<HTMLSpanElement>(null);

  // Spotlight + portrait tilt follow the pointer (mouse/trackpad only)
  useHeroPointer(heroRef);

  /* Stats: the real numbers are in the server HTML (no "0+" if JavaScript is slow
     or off). While the stats card is still fading in, they count up once from 0
     in ~1.6s. If the card is already visible, or under reduced motion, the real
     numbers simply stay. */
  useEffect(() => {
    const box = statsRef.current;
    const counters = [
      [projectsRef.current, projects],
      [experienceRef.current, experience],
    ] as const;
    if (!box || prefersReducedMotion() || parseFloat(getComputedStyle(box).opacity) > 0.5) return;

    const tweens = counters.map(([el, to], i) => {
      if (!el) return null;
      const n = { v: 0 };
      el.textContent = "0";
      return gsap.to(n, {
        v: to,
        duration: 1.6,
        delay: 0.45 + i * 0.12,
        ease: "power3.out",
        onUpdate: () => {
          el.textContent = String(Math.round(n.v));
        },
      });
    });
    return () => {
      tweens.forEach((t) => t?.kill());
      counters.forEach(([el, to]) => el && (el.textContent = String(to))); // never leave a partial count
    };
  }, [projects, experience]);

  return (
    // Phones: the content is taller than the screen, so it gets room under the
    // floating menu (top) and above the content sheet's overlap (bottom); the
    // sticky wrapper in ScrollLayout lets the whole hero scroll into view.
    <section ref={heroRef} className="relative min-h-screen flex items-center justify-center px-6 pt-24 pb-24 md:py-0 overflow-hidden">
      {/* 🌌 Background */}
      <div className="absolute inset-0 -z-10">
        <motion.div
          className="absolute w-[300px] h-[300px] bg-[#00E586]/20 rounded-full blur-3xl top-10 left-10"
          animate={{ x: [0, 80, 0], y: [0, -40, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* soft emerald spotlight: rests behind the text, drifts toward the pointer */}
        <div aria-hidden className="sx-hero-spot" />

        <DotField className="absolute inset-0 h-full w-full" />
      </div>

      {/* 🧠 Hero Content */}
<div className="max-w-7xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-4 items-center relative z-10">

        {/* LEFT */}
        <div className="flex flex-col sm:gap-2 md:gap-4 text-center md:text-left items-center md:items-start">
          {/* Server-rendered and visible from the first paint: each line rises out of
              a mask (CSS only, no JS wait); the title then catches a brief glint. */}
          <div className="flex flex-col gap-4">
            <p className="text-lg text-gray-400">
              <span className="sx-mask">
                <span className="sx-hero-line" style={delay(60)}>Hi I am,</span>
              </span>
            </p>

            <h1 className="font-lato text-xl md:text-2xl">
              <span className="sx-mask">
                <span className="sx-hero-line" style={delay(170)}>Sadeesha Nilakshini</span>
              </span>
            </h1>

            <h2 className="font-inter text-4xl md:text-5xl font-semibold text-[#00E586]">
              <span className="sx-mask">
                <span className="sx-hero-line sx-glint" style={delay(280)}>UI | UX Engineer</span>
              </span>
            </h2>
          </div>

          {/* 🔗 Social Icons */}
          <motion.div
            className="flex gap-3 mt-4 justify-center md:justify-start"
            variants={socialContainer}
            initial="hidden"
            animate="show"
          >
            {[
              { href: "https://github.com/SadeeNilakshi", img: "/git.png" },
              {
                href: "https://www.linkedin.com/in/sadeesha-nilakshini-a592b529a/",
                img: "/business.png",
              },
              {
                href: "https://www.tiktok.com/@thatfrontendgirl",
                img: "/tik_tok.png",
              },
            ].map((icon, i) => (
              <motion.a
                key={i}
                href={icon.href}
                target="_blank"
                variants={socialItem}
                whileHover={{ scale: 1.15, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="w-[45px] h-[45px] bg-[#1E1E1E] rounded-full flex items-center justify-center
                 shadow-[inset_0px_4px_4px_rgba(255,255,255,0.25)]
                 transition-shadow hover:shadow-[0_0_15px_rgba(0,229,134,0.6)]"
              >
                <img src={icon.img} className="w-6 h-6" />
              </motion.a>
            ))}
          </motion.div>

          {/* 🎯 Buttons */}
          <motion.div
            className="flex gap-4 mt-6 justify-center md:justify-start flex-wrap"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5 }}
          >
            <a
              href="#contact"
              className="px-8 py-3 rounded-full text-white font-semibold hover:scale-105 transition-transform"
              style={{
                background:
                  "radial-gradient(ellipse at center, #569A7E 32%, #00C976 100%)",
              }}
            >
              Hire Me
            </a>

           {cv && (
  <button
    onClick={() => {
      const previewUrl = getDrivePreviewUrl(cv);
      const downloadUrl = getDriveDownloadUrl(previewUrl);

      // 🚫 kill cache
      const finalUrl = `${downloadUrl}&nocache=${Date.now()}`;

      // 1️⃣ Open preview (always latest)
      window.open(previewUrl, "_blank");

      // 2️⃣ Force fresh download
      const a = document.createElement("a");
      a.href = finalUrl;
      a.download = "Sadeesha_Nilakshi_CV.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }}
    className="px-8 py-3 rounded-full border border-[#00E586] text-[#00E586]
               hover:bg-[#00E586]/10 transition"
  >
    Download CV
  </button>
)}



          </motion.div>

          {/* 📊 Stats */}
          <div
            ref={statsRef}
            className="inline-flex gap-8 bg-white/5 backdrop-blur-md px-8 py-5 rounded-2xl border border-white/10 max-w-fit mt-6 mx-auto md:mx-0 sx-hero-in"
            style={delay(420)}
          >
            <div className="text-center min-w-[70px]">
              <h3 className="text-3xl font-bold text-[#00E586] tabular-nums">
                <span ref={projectsRef}>{projects}</span>+
              </h3>
              <p className="text-gray-400">Projects</p>
            </div>

            <div className="h-15 w-px bg-white/20" />

            <div className="text-center min-w-[70px]">
              <h3 className="text-3xl font-bold text-[#00E586] tabular-nums">
                <span ref={experienceRef}>{experience}</span>+
              </h3>
              <p className="text-gray-400">Experience</p>
            </div>
          </div>
        </div>

        {/* 🖼️ RIGHT IMAGE */}
        <div className="relative flex items-center justify-center sx-hero-portrait-in" style={delay(200)}>
          <div className="absolute w-[460px] h-[460px] bg-[#00E586]/30 blur-3xl rounded-full animate-pulse" />
          {/* pointer tilt (desktop) → float → turning emerald ring + portrait.
              w-full + max-w: stays a circle when the column is narrower than 440px (tablets) */}
          <div className="sx-tilt relative z-10 w-full max-w-[260px] md:max-w-[440px]">
            <div className="relative animate-[float_6s_ease-in-out_infinite]">
              <span aria-hidden className="sx-ring" />
              <Image
                src="/profile.png"
                alt="Frontend Dev, UI | UX"
                width={440}
                height={440}
                priority
                sizes="(min-width: 768px) 440px, 260px"
                className="hero-image relative rounded-full w-full h-auto aspect-square"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
