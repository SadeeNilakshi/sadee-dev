"use client";

import Image from "next/image";
import { BadgeCheck, GraduationCap, Handshake, Layers } from "lucide-react";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";

// Facts panel: the highlight lines, word for word as before, now grouped as facts.
const facts = [
  {
    icon: GraduationCap,
    label: "Education",
    lines: ["BSc (Hons) in Software Engineering", "Birmingham City University"],
  },
  {
    icon: BadgeCheck,
    label: "Certification",
    lines: ["Certified in Professional UX Design"],
  },
  {
    icon: Layers,
    label: "Focus",
    lines: ["Responsive Design · Interactive Prototypes · Accessibility-First"],
  },
  {
    icon: Handshake,
    label: "Collaboration",
    lines: ["Currently open to freelance projects, collaborations, and full-time opportunities"],
  },
];

export default function AboutClient() {
  return (
    <section id="about" className="relative w-full py-6 md:py-12 px-6">
      <SectionHeading
        className="text-center mb-12 md:mb-16"
        title="About Me"
        titleClassName="text-xl md:text-2xl font-lato text-white"
      />

      {/* Two columns from 1024px: the facts panel (sticky while the story is read)
          and the story itself. Below that: story first, then the facts as a grid. */}
      <div className="sx-about mx-auto max-w-6xl">
        {/* ── Story ── */}
        <div className="sx-about-story">
          <Reveal as="blockquote" className="sx-about-quote">
            <span aria-hidden className="sx-about-quote-mark">
              &ldquo;
            </span>
            Design isn&rsquo;t just how it looks &mdash; it&rsquo;s how it works and how it feels.
          </Reveal>

          <Reveal as="p" delay={80} className="sx-about-lead">
            Hey there! I&rsquo;m <span className="text-[#00E586] font-medium">Sadeesha Nilakshini</span>, a frontend
            developer and UI/UX designer who turns bold ideas into beautiful, interactive experiences. I speak fluent
            HTML, CSS, JavaScript, and Figma &mdash; with a sprinkle of design magic that brings pixels to life.
          </Reveal>

          <Reveal as="p" delay={140} className="sx-about-p">
            Whether it&rsquo;s a responsive web app or a seamless mobile UI, I believe every interaction should feel{" "}
            <span className="sx-ink">intuitive, delightful, and human</span>. I design with empathy and build with
            precision &mdash; crafting user-first interfaces that don&rsquo;t just look good, but feel right.
          </Reveal>

          <Reveal as="p" delay={200} className="sx-about-p">
            My creative process balances aesthetics with logic, blending clean code with captivating visuals to create
            meaningful digital experiences.
          </Reveal>

          <Reveal as="p" delay={260} className="sx-about-signoff">
            <span aria-hidden className="sx-about-signoff-rule" />
            Let&rsquo;s build something users will love at first sight &mdash; and keep coming back to.
          </Reveal>
        </div>

        {/* ── Facts panel ── */}
        <Reveal as="aside" className="sx-about-panel" delay={120}>
          <div className="sx-about-id">
            <span className="sx-about-avatar">
              <Image src="/my_img4.png" alt="" width={112} height={112} sizes="56px" />
            </span>
            <span className="min-w-0">
              <span className="block font-lato text-lg font-semibold text-white">Sadeesha Nilakshini</span>
              <span className="block text-sm text-white/55">Frontend developer · UI/UX designer</span>
            </span>
          </div>

          <dl className="sx-about-facts">
            {facts.map(({ icon: Icon, label, lines }) => (
              <div key={label} className="sx-about-fact">
                <span aria-hidden className="sx-about-fact-icon">
                  <Icon size={18} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <dt className="sx-about-fact-label">{label}</dt>
                  {lines.map((line, i) => (
                    <dd key={line} className={i === 0 ? "sx-about-fact-main" : "sx-about-fact-sub"}>
                      {line}
                    </dd>
                  ))}
                </div>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
