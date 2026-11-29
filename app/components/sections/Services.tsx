"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";

type Service = { title: string; desc: string; icon: string; primary?: boolean; tab?: "uiux" | "frontend" };

// Same six services and wording as before. The two core services (her title is
// UI | UX Engineer) get the large tiles; `tab` links a service to its project category.
const services: Service[] = [
  {
    title: "UI | UX Design",
    primary: true,
    tab: "uiux",
    desc: "Crafting intuitive, user-centered interfaces that balance aesthetics and usability.",
    icon: "/figma.png",
  },
  {
    title: "Frontend Development",
    primary: true,
    tab: "frontend",
    desc: "Transforming designs into fast, responsive, and accessible interfaces using modern frontend technologies.",
    icon: "/coding.png",
  },
  {
    title: "Figma to Frontend",
    tab: "frontend",
    desc: "Pixel-perfect conversion of Figma designs into clean, responsive, production-ready frontend code.",
    icon: "/software.png",
  },
  {
    title: "Mobile App Design",
    tab: "uiux",
    desc: "Designing sleek, usability focused high-performance interfaces for mobile applications.",
    icon: "/mobiledev.png",
  },
  {
    title: "UX Audit & Redesign",
    desc: "Analyzing existing products to identify usability gaps and improve user flows. Data-driven design improvements.",
    icon: "/audit.png",
  },
   {
    title: "Web SEO",
    desc: "Optimizing websites through clean structure, performance improvements, and SEO best practices.",
    icon: "/seo.png",
  },
];

/** Torch border: the emerald edge lights up only near the mouse (motion.css .sx-torch).
 *  One listener for the whole grid; mouse/trackpad only (touch has no hover). */
function torch(e: React.PointerEvent<HTMLDivElement>) {
  if (e.pointerType !== "mouse") return;
  const card = (e.target as HTMLElement).closest<HTMLElement>(".sx-torch");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--sx-mx", `${e.clientX - r.left}px`);
  card.style.setProperty("--sx-my", `${e.clientY - r.top}px`);
}

/** "See related work": opens the matching Projects tab and glides there (Navbar handles the scroll). */
function openWork(tab: string) {
  window.dispatchEvent(new CustomEvent("sx:project-tab", { detail: tab }));
  // Start the glide once the new category has laid out (its height differs), so the
  // page doesn't shift under the scroll and cut it short.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => window.dispatchEvent(new CustomEvent("sx:goto", { detail: "projects" })))
  );
}

export default function Services() {
  return (
    <section id="services" className="relative w-full py-6 md:py-12 px-6 overflow-hidden">
      {/* Section Header */}
      <SectionHeading
        className="text-center mb-14 md:mb-16"
        title="Services"
        titleClassName="text-xl md:text-2xl text-white font-lato"
        subtitle="Crafting experiences, not just products."
        subtitleClassName="mt-3 text-white/70 max-w-xl mx-auto"
      />

      {/* Bento: two large core tiles, then four compact ones.
          1024+: 2 + 4 across · tablet: 2 columns · phone: one column, compact rows. */}
      <div className="sx-svc-grid" onPointerMove={torch}>
        {services.map((service, i) => {
          const primary = !!service.primary;
          return (
            <Reveal
              key={service.title}
              delay={primary ? i * 120 : 180 + (i - 2) * 80}
              className={`sx-svc-cell${primary ? " sx-svc-cell-primary" : ""}`}
            >
              <article className={`sx-torch sx-svc group${primary ? " sx-svc-primary" : ""}`}>
                {/* backdrop: corner wash + oversized icon watermark (clipped to the tile) */}
                <div aria-hidden className="sx-svc-art">
                  {primary && (
                    <Image src={service.icon} alt="" width={260} height={260} className="sx-svc-watermark" />
                  )}
                </div>

                <div className="sx-svc-icon">
                  <Image src={service.icon} alt="" width={75} height={75} />
                </div>

                <div className="sx-svc-body">
                  <h3 className="sx-svc-title">{service.title}</h3>
                  <p className="sx-svc-desc">{service.desc}</p>
                  {service.tab && (
                    <button type="button" className="sx-svc-link" onClick={() => openWork(service.tab!)}>
                      See related work
                      <ArrowRight aria-hidden size={16} strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
