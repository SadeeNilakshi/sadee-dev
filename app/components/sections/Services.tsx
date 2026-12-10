"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import ServiceArt from "./ServiceArt";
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

/** Which services belong together (indexes into `services`): hovering or focusing one
 *  draws a pen-path link to each related tile. */
const RELATED: number[][] = [
  [2, 3, 4], // UI | UX Design → Figma to Frontend, Mobile App Design, UX Audit & Redesign
  [2, 5], // Frontend Development → Figma to Frontend, Web SEO
  [0, 1], // Figma to Frontend bridges both
  [0], // Mobile App Design → UI | UX Design
  [0], // UX Audit & Redesign → UI | UX Design
  [1], // Web SEO → Frontend Development
];

type Link = { d: string; to: [number, number]; from: [number, number] };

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
  const gridRef = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<number | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [sent, setSent] = useState<number | null>(null);

  // Curves from the hovered / focused tile to its related tiles (desktop and tablet;
  // pointer or keyboard — touch has no hover).
  const draw = useCallback((from: number | null) => {
    const grid = gridRef.current;
    if (!grid || from === null || window.innerWidth < 640) return setLinks([]);
    const g = grid.getBoundingClientRect();
    const tiles = Array.from(grid.querySelectorAll<HTMLElement>(".sx-svc"));
    const box = (i: number) => {
      const r = tiles[i].getBoundingClientRect();
      return { x: r.left - g.left + r.width / 2, y: r.top - g.top + r.height / 2, w: r.width, h: r.height };
    };
    const a = box(from);
    setLinks(
      RELATED[from].map((to) => {
        const b = box(to);
        // leave and arrive at the tiles' edges, bowing gently between them
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ex = (w: number, h: number) => Math.min(w / 2 / Math.abs(dx / len || 1e-6), h / 2 / Math.abs(dy / len || 1e-6)) * 0.98;
        const sa = ex(a.w, a.h);
        const sb = ex(b.w, b.h);
        const p1: [number, number] = [a.x + (dx / len) * sa, a.y + (dy / len) * sa];
        const p2: [number, number] = [b.x - (dx / len) * sb, b.y - (dy / len) * sb];
        const bow = Math.min(60, len * 0.18);
        const mx = (p1[0] + p2[0]) / 2 - (dy / len) * bow;
        const my = (p1[1] + p2[1]) / 2 + (dx / len) * bow;
        return { d: `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`, from: p1, to: p2 };
      })
    );
  }, []);

  const enter = (i: number) => {
    setHot(i);
    draw(i);
  };
  const leave = (i: number) => {
    setHot((h) => (h === i ? null : h));
    setLinks([]);
  };

  useEffect(() => {
    if (hot === null) return;
    const redo = () => draw(hot);
    window.addEventListener("resize", redo);
    return () => window.removeEventListener("resize", redo);
  }, [hot, draw]);

  useEffect(() => {
    if (sent === null) return;
    const t = setTimeout(() => setSent(null), 900);
    return () => clearTimeout(t);
  }, [sent]);

  const related = hot === null ? [] : RELATED[hot];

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
      <div ref={gridRef} className="sx-svc-grid" onPointerMove={torch} data-linking={hot !== null ? "" : undefined}>
        {services.map((service, i) => {
          const primary = !!service.primary;
          const linked = related.includes(i);
          return (
            <Reveal
              key={service.title}
              delay={primary ? i * 120 : 180 + (i - 2) * 80}
              className={`sx-svc-cell${primary ? " sx-svc-cell-primary" : ""}`}
            >
              <article
                className={`sx-torch sx-svc group${primary ? " sx-svc-primary" : ""}`}
                data-hot={hot === i ? "" : undefined}
                data-linked={linked ? "" : undefined}
                data-sent={sent === i ? "" : undefined}
                onPointerEnter={(e) => e.pointerType === "mouse" && enter(i)}
                onPointerLeave={(e) => e.pointerType === "mouse" && leave(i)}
                onFocus={() => enter(i)}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && leave(i)}
                style={{ "--k": i } as CSSProperties}
              >
                {/* the tile's frame draws itself in once (pen stroke), then fades */}
                <svg aria-hidden className="sx-svc-frame">
                  <rect x="0.5" y="0.5" width="99%" height="99%" rx={primary ? 24 : 24} pathLength={1} />
                </svg>

                {/* backdrop: corner wash + oversized icon watermark (clipped to the tile) */}
                <div aria-hidden className="sx-svc-art">
                  {primary && (
                    <Image src={service.icon} alt="" width={260} height={260} className="sx-svc-watermark" />
                  )}
                </div>

                {primary && <ServiceArt kind={i === 0 ? "design" : "frontend"} />}

                <div className="sx-svc-icon">
                  <Image src={service.icon} alt="" width={75} height={75} />
                </div>

                <div className="sx-svc-body">
                  <h3 className="sx-svc-title">{service.title}</h3>
                  <p className="sx-svc-desc">{service.desc}</p>
                  {service.tab && (
                    <button
                      type="button"
                      className="sx-svc-link"
                      onClick={() => {
                        setSent(i);
                        openWork(service.tab!);
                      }}
                    >
                      See related work
                      <ArrowRight aria-hidden size={16} strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}

        {/* links between related services */}
        <svg aria-hidden className="sx-svc-links">
          {links.map((l, k) => (
            <g key={`${hot}-${k}`} style={{ "--k": k } as CSSProperties}>
              <path d={l.d} pathLength={1} />
              <rect x={l.from[0] - 3.5} y={l.from[1] - 3.5} width="7" height="7" />
              <rect x={l.to[0] - 3.5} y={l.to[1] - 3.5} width="7" height="7" />
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}
