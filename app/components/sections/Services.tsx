"use client";

import Image from "next/image";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";

const services = [
  {
    title: "UI | UX Design",
    desc: "Crafting intuitive, user-centered interfaces that balance aesthetics and usability.",
    icon: "/figma.png",
  },
  {
    title: "Frontend Development",
    desc: "Transforming designs into fast, responsive, and accessible interfaces using modern frontend technologies.",
    icon: "/coding.png",
  },
  {
    title: "Figma to Frontend",
    desc: "Pixel-perfect conversion of Figma designs into clean, responsive, production-ready frontend code.",
    icon: "/software.png",
  },
  {
    title: "Mobile App Design",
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

export default function Services() {
  return (
    <section
      id="services"
      className="relative w-full py-6 md:py-12 justify-center px-6 overflow-hidden
    "
    >
      {/* Section Header */}
      <SectionHeading
        className="text-center mb-16"
        title="Services"
        titleClassName="text-xl md:text-2xl text-white font-lato"
        subtitle="Crafting experiences, not just products."
        subtitleClassName="mt-3 text-white/70 max-w-xl mx-auto"
      />

      {/* Cards */}
      <div
        /* IMPORTANT: use auto-fit/minmax so the grid centers the last row */
        className="
          services-grid
        "
        onPointerMove={torch}
      >

        {services.map((service, i) => (
          // Entrance: once, in a gentle left-to-right cascade along each row.
          // The card itself keeps its own hover transitions (lift, border, glow).
          <Reveal key={i} delay={(i % 3) * 90} className="w-full max-w-[340px] h-full">
          <div
          className="sx-torch group relative rounded-2xl p-8
              w-full h-full
              flex flex-col items-center text-center
              bg-white/5 backdrop-blur-xl
              border border-white/10
              hover:border-[#00E586]/40 hover:-translate-y-2
              active:scale-[0.985]
              transition-all duration-300 ease-out"
          >
            {/* Icon */}
            <div
              className="
              mb-6 transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-105"
            >
              <Image
                src={service.icon}
                alt=""
                width={75}
                height={75}
              />
            </div>

            {/* Title */}
            <h3 className="text-xl font-medium text-[#00E586] mb-3">
              {service.title}
            </h3>

            {/* Description */}
            <p className="text-white/70 leading-relaxed">
              {service.desc}
            </p>

            {/* Glow on hover */}
            <div
              className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100
              bg-gradient-to-r from-[#00E586]/10 to-transparent
              blur-xl transition-opacity duration-300 pointer-events-none"
            />
          </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
