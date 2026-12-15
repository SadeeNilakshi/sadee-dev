"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { motion, MotionConfig } from "framer-motion";
import { Infinity as InfinityIcon, List as ListIcon, Pause, Play } from "lucide-react";
import SectionHeading from "../motion/SectionHeading";
import Reveal from "../motion/Reveal";
import { useReducedMotion } from "../motion/useMotionPrefs";
import InfinityStage, { type StageHandle } from "./InfinityStage";
import { CATEGORIES, SKILLS, categoryName } from "./skillsData";

type View = "infinity" | "list";
const VIEW_KEY = "sx-skills-view";
const NARROW = "(max-width: 639px)";

function savedView(): View | null {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return v === "list" || v === "infinity" ? v : null;
  } catch {
    return null; // storage blocked
  }
}

/**
 * "Design ∞ Code": her skills travelling a ∞, or the same skills as a list.
 *
 * - Infinity: see InfinityStage. Category pills thin the loop to one group (the tags
 *   glide to new even spacing); click / tap / arrow keys bring a skill to the crossing.
 * - List: the same skills grouped by category, same filter.
 * - Switching morphs each tag from where it is to where it goes (FLIP, transforms only).
 * - The choice is remembered. The list is always in the page for screen readers.
 */
export default function SkillsLoop() {
  const reduced = useReducedMotion();
  const motionOK = !reduced;
  const [view, setView] = useState<View>("infinity");
  const [category, setCategory] = useState<string>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [arrived, setArrived] = useState(false); // the stage skips its entrance after a List → ∞ switch

  // The visitor's earlier choice (after hydration, so the server HTML matches)
  useEffect(() => {
    const v = savedView();
    if (v && v !== "infinity") setView(v);
  }, []);

  // Phones show one category at a time (twenty tags don't fit a phone-sized ∞ legibly)
  useEffect(() => {
    const narrow = window.matchMedia(NARROW);
    const fit = () => {
      if (narrow.matches) setCategory((c) => (c === "all" ? "design" : c));
    };
    fit();
    narrow.addEventListener("change", fit);
    return () => narrow.removeEventListener("change", fit);
  }, []);

  const visibleList = useMemo(
    () => SKILLS.filter((s) => category === "all" || s.category === category),
    [category]
  );
  const visible = useMemo(() => new Set(visibleList.map((s) => s.id)), [visibleList]);

  // a chosen skill that leaves the filter is let go
  useEffect(() => {
    if (selected && !visible.has(selected)) setSelected(null);
  }, [visible, selected]);

  /* ── View switch with a morph ── */
  const stageRef = useRef<StageHandle>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const flip = useRef<{ rects: Map<string, DOMRect>; height: number } | null>(null);

  const measureChips = (scope: string) => {
    const rects = new Map<string, DOMRect>();
    bodyRef.current?.querySelectorAll<HTMLElement>(`${scope} [data-flip]`).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 2) rects.set(el.dataset.flip!, r);
    });
    return rects;
  };

  const choose = (next: View) => {
    if (next === view) return;
    if (motionOK && bodyRef.current) {
      flip.current = {
        rects: measureChips(view === "infinity" ? ".sx-inf-stage" : ".sx-skl-list"),
        height: bodyRef.current.offsetHeight,
      };
    }
    setArrived(next === "infinity");
    setSelected(null);
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // the choice just isn't remembered
    }
  };

  useLayoutEffect(() => {
    const before = flip.current;
    flip.current = null;
    const body = bodyRef.current;
    if (!before || !body) return;
    if (view === "infinity") stageRef.current?.renderNow();
    const after = measureChips(view === "infinity" ? ".sx-inf-stage" : ".sx-skl-list");

    // the container's height eases between the two views
    const h = body.offsetHeight;
    if (Math.abs(h - before.height) > 2) {
      body.animate([{ height: `${before.height}px` }, { height: `${h}px` }], {
        duration: 650,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    }

    let k = 0;
    after.forEach((to, id) => {
      const from = before.rects.get(id);
      const el = body.querySelector<HTMLElement>(
        `${view === "infinity" ? ".sx-inf-stage" : ".sx-skl-list"} [data-flip="${id}"]`
      );
      if (!el) return;
      if (!from) {
        el.animate([{ opacity: 0, transform: "scale(0.8)" }, { opacity: 1, transform: "none" }], {
          duration: 420,
          delay: 250,
          easing: "ease-out",
          fill: "backwards",
        });
        return;
      }
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const s = from.height / (to.height || 1);
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${s.toFixed(3)})` }, { transform: "none" }],
        { duration: 760, delay: k++ * 14, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
      );
    });
  }, [view]);

  /* ── Keyboard on the loop: ← → bring the neighbouring skill to the crossing ── */
  const onStageKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const ids = visibleList.map((s) => s.id);
    if (!ids.length) return;
    const at = selected ? ids.indexOf(selected) : -1;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = at < 0 ? 0 : (at - 1 + ids.length) % ids.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = at < 0 ? 0 : (at + 1) % ids.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = ids.length - 1;
    else if (e.key === "Escape" && selected) {
      e.preventDefault();
      setSelected(null);
      return;
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (selected) setSelected(null);
      else setUserPaused((p) => !p);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    setSelected(ids[next]);
  };

  const onSelect = useCallback((id: string | null) => setSelected(id), []);
  const onHover = useCallback((id: string | null) => setHovered(id), []);

  const focus = selected ?? hovered;
  const focusSkill = focus ? SKILLS.find((s) => s.id === focus) : null;
  const focusIndex = focusSkill ? visibleList.findIndex((s) => s.id === focusSkill.id) + 1 : 0;
  const paused = userPaused || !motionOK;

  const groups = CATEGORIES.filter((c) => category === "all" || c.id === category).map((c) => ({
    ...c,
    skills: SKILLS.filter((s) => s.category === c.id),
  }));

  return (
    <MotionConfig reducedMotion="user">
      <section id="skills" className="relative w-full py-6 md:py-12 px-6">
        <SectionHeading
          className="text-center mb-10 md:mb-12"
          title="Design ∞ Code"
          titleClassName="text-xl md:text-2xl font-lato text-white"
          subtitle="The skills and tools behind my work, in one continuous loop."
          subtitleClassName="mt-3 text-white/70 max-w-xl mx-auto"
        />

        <Reveal className="mx-auto max-w-6xl">
          {/* Toolbar: categories · view switch · pause */}
          <div className="sx-skl-bar">
            <div role="group" aria-label="Show skills from" className="sx-skl-pills">
              {[{ id: "all", name: "All" }, ...CATEGORIES].map((c) => {
                const on = category === c.id;
                const count = c.id === "all" ? SKILLS.length : SKILLS.filter((s) => s.category === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    data-cat={c.id}
                    onClick={() => setCategory(c.id)}
                    className={`sx-skl-pill${on ? " is-on" : ""}${c.id === "all" ? " sx-skl-pill-all" : ""}`}
                  >
                    <span aria-hidden className="sx-skl-dot" />
                    {c.name}
                    <span className="sx-skl-count">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {view === "infinity" && motionOK && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-pressed={userPaused}
                  aria-label={userPaused ? "Play the loop" : "Pause the loop"}
                  className="sx-skl-iconbtn"
                >
                  {userPaused ? <Play size={15} /> : <Pause size={15} />}
                </button>
              )}
              <div role="group" aria-label="Skills view" className="sx-skl-switch">
                {(["infinity", "list"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => choose(v)}
                    className={`sx-skl-switch-btn${view === v ? " is-on" : ""}`}
                  >
                    {view === v && (
                      <motion.span
                        layoutId="sx-skl-switch-pill"
                        aria-hidden
                        className="sx-skl-switch-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span className="relative flex items-center gap-1.5">
                      {v === "infinity" ? <InfinityIcon size={16} /> : <ListIcon size={15} />}
                      {v === "infinity" ? "Infinity" : "List"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div ref={bodyRef} className="sx-skl-body">
            {view === "infinity" && (
              <>
                <InfinityStage
                  ref={stageRef}
                  skills={SKILLS}
                  visible={visible}
                  selected={selected}
                  onSelect={onSelect}
                  onHover={onHover}
                  paused={paused}
                  motionOK={motionOK}
                  instant={arrived}
                  label="Skills on an infinity loop"
                  describedBy="sx-skl-help"
                  onKeyDown={onStageKey}
                />
                <p id="sx-skl-help" className="sr-only">
                  Use the left and right arrow keys to bring a skill to the centre, Space to pause or play, Escape to let go.
                  The same skills are listed below.
                </p>
                {/* caption: what is in focus (announced), or how to use the loop */}
                <div className="sx-skl-caption" aria-live="polite">
                  {focusSkill ? (
                    <>
                      <span className="sx-skl-caption-name">{focusSkill.name}</span>
                      <span className="sx-skl-caption-meta" data-cat={focusSkill.category}>
                        <span aria-hidden className="sx-skl-dot" />
                        {categoryName(focusSkill.category)} · {focusIndex} of {visibleList.length}
                      </span>
                    </>
                  ) : (
                    <span aria-hidden className="sx-skl-caption-help">
                      <span className="sx-skl-help-touch">Swipe the loop · tap a skill</span>
                      <span className="sx-skl-help-mouse">Drag the loop · click a skill</span>
                      <span className="sx-skl-help-keys"> · ← → to step · Space to {paused ? "play" : "pause"}</span>
                    </span>
                  )}
                </div>
              </>
            )}

            {/* List: the same skills, grouped. Screen readers always get it. */}
            <div className={view === "list" ? "sx-skl-list" : "sx-skl-list sr-only"}>
              {groups.map((g) => (
                <div key={g.id} className="sx-skl-group" data-cat={g.id}>
                  <h3 className="sx-skl-group-head">
                    <span aria-hidden className="sx-skl-dot" />
                    {g.name}
                    <span className="sx-skl-count">{g.skills.length}</span>
                  </h3>
                  <ul className="sx-skl-chips">
                    {g.skills.map((s) => (
                      <li key={s.id}>
                        <span className="sx-skl-chip" data-flip={s.id}>
                          <s.Icon aria-hidden className="sx-inf-icon" />
                          {s.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </MotionConfig>
  );
}
