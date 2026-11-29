"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Project } from "@/lib/getProjects";
import ProjectCard from "./ProjectCard";
import ProjectDetails from "./ProjectDetails";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";
import { motion, AnimatePresence, LayoutGroup, MotionConfig } from "framer-motion";

const categories = [
  { label: "Fullstack", key: "fullstack" },
  { label: "UI|UX", key: "uiux" },
  { label: "Frontend", key: "frontend" }
];

const ease = [0.22, 1, 0.36, 1] as const;

const inCategory = (p: Project, key: string) => p.category_id?.trim().toLowerCase() === key;

export default function ProjectsClient({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState("fullstack");
  const [open, setOpen] = useState<{ project: Project; origin: string } | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const close = useCallback(() => setOpen(null), []); // stable: the details view's effects depend on it

  // Services → "See related work" selects the matching category.
  useEffect(() => {
    const onTab = (e: Event) => {
      const key = (e as CustomEvent<string>).detail;
      if (categories.some((c) => c.key === key)) setActive(key);
    };
    window.addEventListener("sx:project-tab", onTab);
    return () => window.removeEventListener("sx:project-tab", onTab);
  }, []);

  const filtered = projects.filter((p) => inCategory(p, active));

  // Tabs follow the ARIA tabs pattern: arrows / Home / End move and select.
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const last = categories.length - 1;
    const next =
      e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setActive(categories[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    // reducedMotion="user": tab glide and card reflow skip transform/layout motion when asked
    <MotionConfig reducedMotion="user">
    <div className="text-center">
      <SectionHeading
        title="Projects"
        titleClassName="text-2xl font-lato"
        subtitle="Real-world solutions, pixel-perfect designs, and interactive experiences."
        subtitleClassName="text-white/70 mt-2"
      />

      {/* TABS — a soft emerald pill and the original gradient underline glide to the
          selected category; each tab shows how many projects it holds. */}
      <div role="tablist" aria-label="Project categories" className="flex justify-center gap-3 md:gap-6 mt-8 flex-wrap">
        {categories.map((cat, i) => {
          const selected = active === cat.key;
          const count = projects.filter((p) => inCategory(p, cat.key)).length;
          return (
            <button
              key={cat.key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              id={`sx-tab-${cat.key}`}
              aria-selected={selected}
              aria-controls="sx-projects-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(cat.key)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`relative px-4 py-2 text-md md:text-lg font-lato rounded-full transition-colors duration-300
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]/70
                ${selected ? "text-white" : "text-white/60 hover:text-white/90"}`}
            >
              {selected && (
                <motion.span
                  layoutId="sx-tab-pill"
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-[#00E586]/[0.08] shadow-[inset_0_0_0_1px_rgba(0,229,134,0.22)]"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                />
              )}
              <span className="relative">
                {cat.label}
                <span className={`ml-2 text-xs tabular-nums ${selected ? "text-[#00E586]" : "text-white/40"}`}>{count}</span>
              </span>
              {selected && (
                <motion.span
                  layoutId="sx-tab-underline"
                  aria-hidden
                  className="absolute left-3 right-3 -bottom-1 h-[2px] bg-gradient-to-r from-[#00e586] to-[#007343]"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* GRID — the first appearance is a single entrance once in view; switching
          category reflows the cards smoothly (layout animation) instead of popping.
          The server HTML shows the cards fully (no hidden start state). */}
      <Reveal>
        <div
          id="sx-projects-panel"
          role="tabpanel"
          aria-labelledby={`sx-tab-${active}`}
          className="mt-14 flex flex-wrap justify-center gap-8 lg:gap-12"
        >
          <LayoutGroup>
            <AnimatePresence mode="popLayout" initial={false}>
              {filtered.map((project, i) => (
                <motion.div
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease, delay: i * 0.06 } }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.25 } }}
                  transition={{ layout: { duration: 0.45, ease } }}
                  className="flex"
                >
                  <ProjectCard project={project} onOpen={(origin) => setOpen({ project, origin })} />
                </motion.div>
              ))}
            </AnimatePresence>
          </LayoutGroup>
        </div>
      </Reveal>

      <ProjectDetails project={open?.project ?? null} origin={open?.origin} onClose={close} />
    </div>
    </MotionConfig>
  );
}
