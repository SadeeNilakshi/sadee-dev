"use client";
export const dynamic = "force-dynamic";
import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { motion, Variants } from "framer-motion";
import { Award } from "lucide-react";
import { useHeroPointer } from "./useHeroPointer";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

gsap.registerPlugin(ScrollTrigger);

// Entrance delay for the CSS first-paint animations (motion.css: .sx-hero-in / .sx-hero-line)
const delay = (ms: number) => ({ "--sx-delay": `${ms}ms` }) as CSSProperties;

// Tools on the portrait orbit: her own Dev Stack icons (public/), decorative.
const ORBIT = ["/vscode.png", "/firebase.png", "/Android_Studio.png", "/intelij.png"];

// Glass tags around the portrait: her own words (About highlights). `depth` sets
// how far each drifts with the pointer.
const TAGS = [
  { text: "Responsive Design", pos: "sx-tag-a", depth: 1 },
  { text: "Interactive Prototypes", pos: "sx-tag-b", depth: -0.7 },
  { text: "Accessibility-First", pos: "sx-tag-c", depth: 0.55 },
];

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
  const lensRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const projectsRef = useRef<HTMLSpanElement>(null);
  const experienceRef = useRef<HTMLSpanElement>(null);

  // Spotlight + portrait tilt + rim light follow the pointer (mouse/trackpad only)
  useHeroPointer(heroRef);

  /* Hand-off to the content: as the sheet rises, the lens recedes and its orbit turns
     on (scrubbed by scroll). Ambient loops pause once the sheet covers the hero. */
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let raf = 0;
    const covered = () => {
      raf = 0;
      const on = window.scrollY > hero.offsetHeight * 0.9;
      if (on !== (hero.dataset.sxCovered === "true")) hero.dataset.sxCovered = on ? "true" : "";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(covered);
    };
    covered();
    window.addEventListener("scroll", onScroll, { passive: true });

    let tweens: gsap.core.Tween[] = [];
    if (!prefersReducedMotion() && lensRef.current && orbitRef.current) {
      const range = { start: 0, end: () => window.innerHeight, scrub: 0.6 };
      tweens = [
        gsap.to(lensRef.current, { scale: 0.86, y: 46, ease: "none", scrollTrigger: { ...range } }),
        gsap.to(orbitRef.current, { rotate: 70, ease: "none", scrollTrigger: { ...range } }),
      ];
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      tweens.forEach((t) => {
        t.scrollTrigger?.kill();
        t.kill();
      });
    };
  }, []);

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
        {/* drifting emerald glow (CSS, so it can pause while the hero is covered) */}
        <div aria-hidden className="sx-hero-blob" />

        {/* soft emerald spotlight: rests behind the text, drifts toward the pointer */}
        <div aria-hidden className="sx-hero-spot" />

        {/* a designer's dot grid: faint everywhere, lit around the pointer */}
        <div aria-hidden className="sx-hero-grid" />
        <div aria-hidden className="sx-hero-grid sx-hero-grid-lit" />
      </div>

      {/* 🧠 Hero Content */}
<div className="max-w-7xl w-full grid grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-12 md:gap-6 lg:gap-12 items-center relative z-10">

        {/* LEFT */}
        <div className="flex flex-col sm:gap-2 md:gap-4 text-center md:text-left items-center md:items-start">
          {/* Server-rendered and visible from the first paint: each line rises out of
              a mask (CSS only, no JS wait); the title then catches a brief glint. */}
          {/* Hierarchy: her name is the headline, the role sits under it as a
              signature line, and one sentence (her own words, from About) says
              what she does. */}
          <div className="flex flex-col items-center md:items-start">
            <p className="sx-eyebrow text-base md:text-lg text-gray-400">
              <span className="sx-mask">
                <span className="sx-hero-line" style={delay(60)}>Hi I am,</span>
              </span>
            </p>

            {/* her first name arrives letter by letter; the family name rises and an
                emerald light sweeps across its gradient */}
            <h1
              aria-label="Sadeesha Nilakshini"
              className="font-lato mt-3 md:mt-4 font-extrabold text-white leading-[0.98] tracking-[-0.025em] text-[clamp(2.75rem,6.4vw,5.6rem)]"
            >
              <span aria-hidden className="sx-mask block pb-[0.06em]">
                {Array.from("Sadeesha").map((ch, i) => (
                  <span key={i} className="sx-hero-line" style={delay(140 + i * 38)}>
                    {ch}
                  </span>
                ))}
              </span>{" "}
              <span aria-hidden className="sx-mask block pb-[0.08em]">
                <span className="sx-hero-line sx-name-accent sx-name-sweep" style={delay(380)}>Nilakshini</span>
              </span>
            </h1>

            <h2 className="font-inter mt-4 md:mt-5 flex items-center gap-3 text-2xl md:text-[1.9rem] font-semibold text-[#00E586]">
              <span aria-hidden className="sx-role-rule sx-hero-in" style={delay(520)} />
              <span className="sx-mask">
                <span className="sx-hero-line sx-glint" style={delay(330)}>UI | UX Engineer</span>
              </span>
            </h2>

            <p className="sx-hero-in mt-4 max-w-[30rem] text-base md:text-lg leading-relaxed text-white/65" style={delay(460)}>
              Frontend developer and UI/UX designer turning bold ideas into beautiful, interactive experiences.
            </p>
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

          {/* 📊 Proof strip: only verified facts. The two numbers come from Firestore
              (experience/main, managed in the admin panel); the certification is
              from her About section. */}
          <div
            ref={statsRef}
            className="sx-proof sx-hero-in mt-8 w-full max-w-[25rem] md:max-w-[30rem] grid grid-cols-[1fr_1fr_1.35fr] text-left"
            style={delay(420)}
          >
            <div className="sx-proof-cell">
              <p className="sx-proof-value tabular-nums">
                <span ref={projectsRef}>{projects}</span>+
              </p>
              <p className="sx-proof-label">Projects</p>
            </div>

            <div className="sx-proof-cell">
              <p className="sx-proof-value tabular-nums">
                <span ref={experienceRef}>{experience}</span>+
              </p>
              <p className="sx-proof-label">Experience</p>
            </div>

            <div className="sx-proof-cell">
              <p className="sx-proof-value flex items-center gap-1.5">
                <Award aria-hidden className="h-[0.9em] w-[0.9em] shrink-0" strokeWidth={2.2} />
                <span className="text-[0.62em] font-semibold tracking-wide uppercase">Certified</span>
              </p>
              <p className="sx-proof-label">Professional UX Design</p>
            </div>
          </div>
        </div>

        {/* 🖼️ RIGHT: the portrait "lens". Layers, back to front: emerald glow,
            a slow orbit carrying four of her own tools (from her Dev Stack), the
            portrait with its turning ring, and three of her own focus areas on
            glass tags that drift with the pointer at different depths. Flat 2D. */}
        <div className="relative flex items-center justify-center sx-hero-portrait-in" style={delay(200)}>
          <div ref={lensRef} className="sx-lens relative w-full max-w-[320px] sm:max-w-[360px] md:max-w-[520px] aspect-square">
            <div aria-hidden className="sx-par sx-par-glow">
              <div className="sx-lens-glow" />
            </div>

            {/* orbit: its lit arc draws itself in, then her tools launch outward from the
                portrait to their places and keep circling (icons stay upright) */}
            <div aria-hidden className="sx-par sx-par-orbit">
              <div ref={orbitRef} className="absolute inset-0">
                <div className="sx-orbit">
                  <svg className="sx-orbit-arc" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="49.5" pathLength={1} />
                  </svg>
                  {ORBIT.map((tool, i) => (
                    <span key={tool} className="sx-sat" style={{ "--a": `${i * 90 + 25}deg` } as CSSProperties}>
                      <span className="sx-sat-pop" style={{ "--i": i } as CSSProperties}>
                        <span className="sx-sat-face">
                          {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative icon */}
                          <img src={tool} alt="" className="h-[58%] w-[58%] object-contain" />
                        </span>
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* pointer tilt (desktop) → float → turning emerald ring + rim light + portrait */}
            <div className="sx-tilt absolute inset-[13%] z-10">
              <div className="sx-floaty relative h-full w-full animate-[float_6s_ease-in-out_infinite]">
                <span aria-hidden className="sx-ring" />
                <span aria-hidden className="sx-lens-rim" />
                <Image
                  src="/profile.png"
                  alt="Frontend Dev, UI | UX"
                  width={440}
                  height={440}
                  priority
                  sizes="(min-width: 768px) 400px, 270px"
                  className="hero-image relative rounded-full w-full h-auto aspect-square"
                />
              </div>
            </div>

            {TAGS.map((tag, i) => (
              <div key={tag.text} aria-hidden className={`sx-tag-pos ${tag.pos} sx-hero-in hidden lg:block`} style={delay(900 + i * 140)}>
                <span className="sx-tag" style={{ "--depth": tag.depth } as CSSProperties}>
                  <span className="sx-tag-dot" />
                  {tag.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* scroll cue (desktop) */}
      <div aria-hidden className="sx-scroll-cue sx-hero-in hidden md:flex" style={delay(1400)}>
        <span className="sx-scroll-line" />
        Scroll
      </div>
    </section>
  );
}
