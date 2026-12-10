"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Project } from "@/lib/getProjects";
import ProjectCard from "./ProjectCard";
import ProjectDetails from "./ProjectDetails";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";
import { motion, AnimatePresence, MotionConfig, type Variants } from "framer-motion";
import { prefersReducedMotion } from "../motion/useMotionPrefs";

const categories = [
  { label: "Fullstack", key: "fullstack" },
  { label: "UI|UX", key: "uiux" },
  { label: "Frontend", key: "frontend" }
];

const ease = [0.22, 1, 0.36, 1] as const;

const inCategory = (p: Project, key: string) => p.category_id?.trim().toLowerCase() === key;

// Switching category slides the content toward the side of the chosen tab.
const slide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 36 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.45, ease } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -36, transition: { duration: 0.2 } }),
};

// Columns for the cards under the featured one, chosen so rows fill evenly.
const columnsFor = (n: number) => (n <= 3 ? Math.max(n, 1) : n === 4 ? 4 : 3);

export default function ProjectsClient({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState("fullstack");
  const [switched, setSwitched] = useState(false); // cards stagger in after the first category change
  const [arrived, setArrived] = useState(false); // pulse after "See related work" brings the visitor here
  const [dir, setDir] = useState(1);
  const [open, setOpen] = useState<{ project: Project; origin: string } | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const close = useCallback(() => setOpen(null), []); // stable: the details view's effects depend on it

  const select = useCallback(
    (key: string) => {
      const from = categories.findIndex((c) => c.key === active);
      const to = categories.findIndex((c) => c.key === key);
      if (to === from || to < 0) return;
      setDir(to > from ? 1 : -1);
      setSwitched(true);
      setActive(key);
    },
    [active]
  );

  // Services → "See related work" selects the matching category.
  useEffect(() => {
    const onTab = (e: Event) => {
      const key = (e as CustomEvent<string>).detail;
      if (!categories.some((c) => c.key === key)) return;
      select(key);
      setArrived(true);
    };
    window.addEventListener("sx:project-tab", onTab);
    return () => window.removeEventListener("sx:project-tab", onTab);
  }, [select]);

  useEffect(() => {
    if (!arrived) return;
    const t = setTimeout(() => setArrived(false), 2200);
    return () => clearTimeout(t);
  }, [arrived]);

  const filtered = projects.filter((p) => inCategory(p, active));
  const [featured, ...rest] = filtered; // newest first (ordered by createdAt)
  const label = categories.find((c) => c.key === active)?.label;

  // Phone carousel: which card is in view (dots), and jumping to one.
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (!scroller) return; // a new category mounts a new scroller; its first card reports in
    const cards = Array.from(scroller.querySelectorAll<HTMLElement>(".sx-pcard"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(cards.indexOf(e.target as HTMLElement));
      },
      { root: scroller, threshold: 0.6 }
    );
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [scroller]);

  const goTo = (i: number) => {
    const card = scroller?.querySelectorAll<HTMLElement>(".sx-pcard")[i];
    if (!scroller || !card) return;
    const pad = parseFloat(getComputedStyle(scroller).paddingLeft) || 0;
    scroller.scrollTo({ left: card.offsetLeft - pad, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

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
    select(categories[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    // reducedMotion="user": tab glide and content slide skip transform motion when asked
    <MotionConfig reducedMotion="user">
    <div className="text-center">
      <SectionHeading
        title="Projects"
        titleClassName="text-2xl font-lato"
        subtitle="Real-world solutions, pixel-perfect designs, and interactive experiences."
        subtitleClassName="text-white/70 mt-2 px-6"
      />

      {/* TABS — a soft emerald pill and the original gradient underline glide to the
          selected category; each tab shows how many projects it holds. */}
      <div role="tablist" aria-label="Project categories" className="flex justify-center gap-1 sm:gap-3 md:gap-6 mt-8 flex-wrap px-2 sm:px-6">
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
              onClick={() => select(cat.key)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`relative px-2.5 sm:px-4 py-2 text-[15px] sm:text-base md:text-lg font-lato whitespace-nowrap rounded-full transition-colors duration-300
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
                <span className={`ml-1.5 sm:ml-2 text-xs tabular-nums ${selected ? "text-[#00E586]" : "text-white/40"}`}>{count}</span>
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

      {/* CONTENT — the newest project of the category is featured wide (tablet and up),
          the rest follow in a grid that fills its rows. On phones every card sits in
          one swipeable row with position dots. The server HTML shows it all. */}
      <Reveal>
        <div
          id="sx-projects-panel"
          role="tabpanel"
          aria-labelledby={`sx-tab-${active}`}
          className="mt-12 md:mt-14 text-left"
          data-arrived={arrived ? "" : undefined}
        >
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={active}
              custom={dir}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              data-anim={switched ? "" : undefined}
            >
              <div ref={setScroller} className="sx-pgrid">
                {featured && (
                  <div className="sx-pfeat">
                    <ProjectCard
                      project={featured}
                      featured
                      label={label}
                      index={0}
                      onOpen={(origin) => setOpen({ project: featured, origin })}
                    />
                  </div>
                )}
                {rest.length > 0 && (
                  <div className="sx-plist" style={{ "--cols": columnsFor(rest.length) } as CSSProperties}>
                    {rest.map((project, i) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        label={label}
                        index={i + 1}
                        onOpen={(origin) => setOpen({ project, origin })}
                      />
                    ))}
                  </div>
                )}
              </div>

              {filtered.length > 1 && (
                <div className="sx-pdots" role="group" aria-label="Choose a project">
                  {filtered.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`${i + 1} of ${filtered.length}: ${p.name}`}
                      aria-current={i === current ? "true" : undefined}
                      onClick={() => goTo(i)}
                      className={`sx-pdot${i === current ? " is-on" : ""}`}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </Reveal>

      <ProjectDetails project={open?.project ?? null} origin={open?.origin} onClose={close} />
    </div>
    </MotionConfig>
  );
}
