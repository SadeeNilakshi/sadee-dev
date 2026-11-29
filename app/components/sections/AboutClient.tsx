"use client";

import { useRef } from "react";
import { GraduationCap, Smartphone, Target } from "lucide-react";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";
import { useReadingLight } from "../motion/useReadingLight";

// The highlight lines, word for word as before; icons replace the emoji (📱 🎯 🎓).
const highlights = [
  {
    icon: Smartphone,
    lines: [{ text: "Responsive Design · Interactive Prototypes · Accessibility-First", accent: true }],
  },
  {
    icon: Target,
    lines: [{ text: "Currently open to freelance projects, collaborations, and full-time opportunities", accent: false }],
  },
  {
    icon: GraduationCap,
    lines: [
      { text: "BSc (Hons) in Software Engineering – Birmingham City University", accent: true },
      { text: "Certified in Professional UX Design", accent: false },
    ],
  },
];

export default function AboutClient() {
  const cardRef = useRef<HTMLDivElement>(null);
  useReadingLight(cardRef); // paragraphs brighten as they reach eye level

  return (
    <section
      id="about"
      className="relative w-full py-6 md:py-12 flex flex-col items-center justify-center px-6
    "
    >
      {/* Section Header */}
      <SectionHeading
        className="text-center mb-12"
        title="About Me"
        titleClassName="text-xl md:text-2xl font-lato text-white"
        subtitle="Design isn’t just how it looks — it’s how it works and how it feels."
        subtitleClassName="mt-3 text-white/70 max-w-xl mx-auto"
      />

      {/* Content Card — enters once (no more endless float or replay on every pass) */}
      <Reveal
        className="
    max-w-6xl w-full
    backdrop-blur-xl
    border border-white/10
    rounded-4xl
    p-8 md:p-12
    text-white/90
    leading-relaxed
    space-y-6
    flex flex-col items-center text-center
  "
      >
        <div ref={cardRef} className="space-y-6">
        <p className="sx-read">
          Hey there! I’m{" "}
          <span className="text-[#00E586] font-medium font-xl">
            Sadeesha Nilakshini
          </span>
          , a frontend developer and UI/UX designer who turns bold ideas into
          beautiful, interactive experiences. I speak fluent HTML, CSS,
          JavaScript, and Figma — with a sprinkle of design magic that brings
          pixels to life.
        </p>

        <p className="sx-read">
          Whether it’s a responsive web app or a seamless mobile UI, I believe every interaction should feel intuitive, delightful, and human.
          I design with empathy and build with precision — crafting user-first
          interfaces that don’t just look good, but feel right.
        </p>

        <p className="sx-read">
          My creative process balances aesthetics with logic, blending clean
          code with captivating visuals to create meaningful digital
          experiences.
        </p>

        <p className="sx-read">
          Let’s build something users will love at first sight — and keep
          coming back to.
        </p>
        </div>

        {/* Highlights: small glass chips, settling in one after another */}
        <ul className="pt-4 flex flex-col items-center gap-3 text-sm md:text-base">
          {highlights.map(({ icon: Icon, lines }, i) => (
            <Reveal as="li" key={i} delay={i * 110} className="max-w-full">
              <div
                className="inline-flex max-w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03]
                           px-4 py-2.5 text-left transition-colors duration-300 hover:border-[#00E586]/35 hover:bg-[#00E586]/[0.04]"
              >
                <span
                  aria-hidden
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#00E586]/10 text-[#00E586]
                             shadow-[inset_0_0_0_1px_rgba(0,229,134,0.25)]"
                >
                  <Icon size={16} strokeWidth={2} />
                </span>
                <span className="min-w-0">
                  {lines.map((line) => (
                    <span
                      key={line.text}
                      className={`block ${line.accent ? "text-[#00E586] font-medium" : "text-white/80"}`}
                    >
                      {line.text}
                    </span>
                  ))}
                </span>
              </div>
            </Reveal>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
