"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { BadgeCheck, GraduationCap, Handshake, Layers } from "lucide-react";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";
import MiniMe from "../minime/MiniMe";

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

const QUOTE = "Design isn’t just how it looks — it’s how it works and how it feels.";

export default function AboutClient() {
  const storyRef = useRef<HTMLDivElement>(null);

  /* Reading rail (two-column layout): as the story is read, a line fills down the facts
     panel and each fact lights in turn. Only adds light — nothing is ever dimmed — and
     only writes when a value changes. */
  useEffect(() => {
    const story = storyRef.current;
    const panel = story?.parentElement?.querySelector<HTMLElement>(".sx-about-panel");
    if (!story || !panel) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const facts = Array.from(panel.querySelectorAll<HTMLElement>(".sx-about-fact"));
    let raf = 0;
    let last = -1;
    const update = () => {
      raf = 0;
      if (!wide.matches) {
        panel.style.removeProperty("--sx-read");
        facts.forEach((f) => delete f.dataset.lit);
        last = -1;
        return;
      }
      const r = story.getBoundingClientRect();
      const line = window.innerHeight * 0.62;
      const p = Math.max(0, Math.min(1, (line - r.top) / (r.height || 1)));
      const q = Math.round(p * 200) / 200;
      if (q === last) return;
      last = q;
      panel.style.setProperty("--sx-read", String(q));
      facts.forEach((f, i) => {
        const on = q >= (i + 0.35) / facts.length;
        if (on !== (f.dataset.lit === "true")) f.dataset.lit = on ? "true" : "";
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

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
        <div ref={storyRef} className="sx-about-story">
          {/* the pull quote rises word by word, after its mark lands */}
          <Reveal as="blockquote" variant="draw" className="sx-about-quote">
            <span aria-hidden className="sx-about-quote-mark">
              &ldquo;
            </span>
            <span className="sr-only">{QUOTE}</span>
            <span aria-hidden>
              {QUOTE.split(" ").map((w, i) => (
                <span key={i}>
                  <span className="sx-qw">
                    <span style={{ "--i": i } as CSSProperties}>{w}</span>
                  </span>{" "}
                </span>
              ))}
            </span>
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
        {/* her Mini-Me stands on the facts panel (the panel keeps its sticky reading rail) */}
        <div className="sx-about-side">
        <MiniMe />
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

          {/* the facts list carries the reading rail (its ::before / ::after, 1024+) */}
          <dl className="sx-about-facts">
            {facts.map(({ icon: Icon, label, lines }, i) => (
              <div key={label} className="sx-about-fact" style={{ "--k": i } as CSSProperties}>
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
      </div>
    </section>
  );
}
