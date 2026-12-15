"use client";

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CROSSING, geometry, loopDelta, measure, stillPoint, stillStrands } from "./infinityPath";
import type { Skill } from "./skillsData";

/* Motion constants (px per second along the curve, and easing rates per second) */
const SPEED = 34; // idle flow
const SPEED_NARROW = 24;
const SETTLE = 1.6; // a fling eases back to the idle flow
const STOP = 7; // hover / pause brings the flow to rest
const PRESENT = 4.5; // a chosen tag glides to the crossing
const SPREAD = 5; // tags re-space after a category change
const FADE = 7; // tags fading in / out of a category
const MAX_FLING = 0.9; // loops per second

export type StageHandle = {
  /** Draws the current state at once (used before a view morph measures the tags). */
  renderNow: () => void;
};

type Props = {
  skills: Skill[];
  visible: Set<string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  paused: boolean;
  motionOK: boolean;
  /** Skip the first-view entrance (e.g. when arriving from the List view). */
  instant?: boolean;
  label: string;
  describedBy?: string;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
};

/**
 * Skills travelling along a ∞. Plain DOM + transforms on one requestAnimationFrame
 * loop: tags are spaced by arc length, the strands cross with real depth (front strand
 * over back), and a spark of light runs the loop. Drag or swipe sideways to scrub
 * (with a little inertia), hover to hold, click / tap a tag — or use the arrow keys —
 * to bring it to the crossing. The loop sleeps when it is off screen, paused or settled,
 * and never runs under reduced motion (then everything is placed once, still).
 *
 * The server renders the same tags at their still positions (percentages), so the
 * figure is there before — and without — JavaScript.
 */
const InfinityStage = forwardRef<StageHandle, Props>(function InfinityStage(
  { skills, visible, selected, onSelect, onHover, paused, motionOK, instant = false, label, describedBy, onKeyDown },
  ref
) {
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const frontRef = useRef<SVGPathElement>(null);
  const backRef = useRef<SVGPathElement>(null);
  const frontGlowRef = useRef<SVGPathElement>(null);
  const trackRef = useRef<SVGPathElement>(null);
  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const sparkRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const anchorsRef = useRef<HTMLDivElement>(null);

  // Live inputs for the loop (it reads refs, so it never restarts on a re-render)
  const input = useRef({ visible, selected, paused, motionOK });
  const kickRef = useRef<() => void>(() => {});
  const renderRef = useRef<() => void>(() => {});

  useImperativeHandle(ref, () => ({ renderNow: () => renderRef.current() }), []);

  useEffect(() => {
    input.current = { visible, selected, paused, motionOK };
    kickRef.current();
  }, [visible, selected, paused, motionOK]);

  // The engine
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const n = skills.length;
    let width = stage.clientWidth;
    let height = stage.clientHeight;
    let curve = measure(geometry(width, height));
    // Narrow screens: keep wide tags inside the viewport where the loops reach the edges
    const room = { left: 0, right: 0, half: [] as number[] };
    const measureRoom = () => {
      const r = stage.getBoundingClientRect();
      room.left = r.left;
      room.right = window.innerWidth - r.right;
      room.half = itemRefs.current.map((el) => (el ? el.offsetWidth / 2 : 0));
    };
    measureRoom();

    const order = () => skills.map((s, i) => (input.current.visible.has(s.id) ? i : -1)).filter((i) => i >= 0);
    const targets = () => {
      const t = new Array<number>(n).fill(0);
      const vis = order();
      vis.forEach((i, k) => (t[i] = k / vis.length));
      return t;
    };

    const base = targets();
    const alpha = skills.map((s) => (input.current.visible.has(s.id) ? 1 : 0));
    let phase = 0;
    let velocity = 0; // loops per second
    let spark = 0;
    let hovered: number | null = null;
    let onScreen = false;
    let introStart = instant || !input.current.motionOK ? -1 : 0; // 0: waits for first view, -1: none
    let frame = 0;
    let last = performance.now();
    const drag = { active: false, moved: false, id: -1, x0: 0, x: 0, t: 0, tag: -1 };

    const idle = () => (width < 640 ? SPEED_NARROW : SPEED) / curve.length;
    const presentPhase = (i: number, t: number[]) => {
      const target = CROSSING - t[i];
      return phase + loopDelta(phase, target);
    };

    // Free the tags from their still (percentage) positions: from here on transforms place them
    itemRefs.current.forEach((el) => {
      if (!el) return;
      el.style.left = "0px";
      el.style.top = "0px";
    });

    function layoutSvg() {
      const front = curve.strand("front");
      const back = curve.strand("back");
      svgRefs.current.forEach((svg) => svg?.setAttribute("viewBox", `0 0 ${width} ${height}`));
      frontRef.current?.setAttribute("d", front);
      frontGlowRef.current?.setAttribute("d", front);
      backRef.current?.setAttribute("d", back);
      trackRef.current?.setAttribute("d", front + back.replace(/^M/, "L"));
      const a = anchorsRef.current;
      if (a) {
        const g = geometry(width, height);
        a.style.setProperty("--cx", `${g.cx}px`);
        a.style.setProperty("--cy", `${g.cy}px`);
        a.style.setProperty("--lx", `${g.cx - g.ax}px`);
        a.style.setProperty("--rx", `${g.cx + g.ax}px`);
      }
    }

    const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
    const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

    function render(now = performance.now()) {
      const sel = input.current.selected;
      const vis = order();
      for (let i = 0; i < n; i++) {
        const el = itemRefs.current[i];
        if (!el) continue;
        let u = base[i] + phase;
        let a = alpha[i];
        let grow = 1;
        if (introStart > 0) {
          const k = vis.indexOf(i);
          const e = easeOut((now - introStart - 650 - Math.max(0, k) * 55) / 950);
          u = CROSSING + loopDelta(CROSSING, u) * e;
          a *= e;
          grow = 0.55 + 0.45 * e;
        }
        const p = curve.at(u);
        const d = (p.z + 1) / 2; // 0 back · 1 front
        const hot = i === hovered || skills[i].id === sel;
        const scale = (hot ? 1.14 : 0.8 + 0.28 * d) * (0.72 + 0.28 * a) * grow;
        if (width < 640) {
          const half = (room.half[i] || 0) * scale;
          p.x = Math.max(half + 6 - room.left, Math.min(width + room.right - half - 6, p.x));
        }
        const opacity = (hot ? 1 : 0.4 + 0.6 * d) * a;
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(hot ? 400 : Math.round(d * 200) + 1);
        el.style.pointerEvents = a > 0.5 ? "" : "none";
        el.dataset.hot = hot ? "true" : "";
      }
      // the spark and its trail
      sparkRefs.current.forEach((s, k) => {
        if (!s) return;
        const p = curve.at(spark - k * 0.0065);
        const d = (p.z + 1) / 2;
        s.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(1 - k * 0.22).toFixed(2)})`;
        s.style.opacity = input.current.motionOK ? ((0.35 + 0.65 * d) * (1 - k * 0.24)).toFixed(3) : "0";
        s.style.zIndex = String(d > 0.5 ? 150 : 2);
      });
    }
    renderRef.current = render;

    // Returns true while anything is still moving
    function step(dt: number, now: number) {
      const { selected: sel, paused: still, motionOK } = input.current;
      const t = targets();
      let moving = false;

      if (!drag.active) {
        const selIndex = sel ? skills.findIndex((s) => s.id === sel) : -1;
        if (selIndex >= 0 && input.current.visible.has(sel!)) {
          const to = presentPhase(selIndex, t);
          const d = to - phase;
          phase += motionOK ? d * ease(PRESENT, dt) : d;
          velocity = 0;
          if (Math.abs(d) > 1e-4) moving = true;
        } else if (!motionOK) {
          velocity = 0; // still mode: nothing drifts
        } else {
          const want = still || hovered !== null ? 0 : idle();
          const rate = still || hovered !== null ? STOP : SETTLE;
          velocity += (want - velocity) * ease(rate, dt);
          phase += velocity * dt;
          if (Math.abs(velocity) > 1e-5 || want !== 0) moving = true;
        }
      } else moving = true;

      for (let i = 0; i < n; i++) {
        const d = loopDelta(base[i], t[i]);
        base[i] += motionOK ? d * ease(SPREAD, dt) : d;
        const wantA = input.current.visible.has(skills[i].id) ? 1 : 0;
        const da = wantA - alpha[i];
        alpha[i] += motionOK ? da * ease(FADE, dt) : da;
        if (Math.abs(d) > 1e-4 || Math.abs(da) > 1e-3) moving = true;
      }

      if (!still && motionOK) {
        spark += idle() * 2.4 * dt;
        moving = true;
      }
      if (introStart > 0) {
        if (now - introStart > 650 + n * 55 + 1000) introStart = -1;
        else moving = true;
      }
      return moving;
    }

    function tick(now: number) {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!onScreen) return; // asleep until it scrolls back in (kick)
      const moving = step(dt, now);
      render(now);
      if (moving) frame = requestAnimationFrame(tick);
    }

    function kick() {
      if (!input.current.motionOK) {
        // still mode: settle everything at once and draw a single frame
        step(1, performance.now());
        render();
        return;
      }
      if (frame || !onScreen) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    kickRef.current = kick;

    /* Entrance (first time it is seen): the strands draw out from the crossing, the
       anchors pop, then the tags stream out of the crossing to their places. */
    function playEntrance(now: number) {
      introStart = now;
      const opts = { duration: 1300, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "both" as const };
      [backRef.current, trackRef.current, frontRef.current, frontGlowRef.current].forEach((p, k) =>
        p?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ...opts, delay: k < 2 ? 0 : 220 })
      );
      anchorsRef.current
        ?.querySelectorAll<HTMLElement>("[data-anchor]")
        .forEach((el, k) =>
          el.animate(
            [{ transform: "translate(-50%, -50%) scale(0)", opacity: 0 }, { transform: "translate(-50%, -50%) scale(1)", opacity: 1 }],
            { duration: 420, delay: 700 + k * 90, easing: "cubic-bezier(0.2, 1.4, 0.4, 1)", fill: "both" }
          )
        );
    }

    const io = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen && introStart === 0) {
          if (input.current.motionOK) playEntrance(performance.now());
          else introStart = -1;
        }
        if (onScreen) kick();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(stage);

    const ro = new ResizeObserver(() => {
      if (stage.clientWidth === width && stage.clientHeight === height) return;
      width = stage.clientWidth;
      height = stage.clientHeight;
      curve = measure(geometry(width, height));
      measureRoom();
      layoutSvg();
      render();
      kick();
    });
    ro.observe(stage);

    /* Pointer: hover holds the flow; a sideways drag scrubs it; a click/tap on a tag
       brings it to the crossing (again: lets it go). Vertical swipes still scroll. */
    const tagIndex = (e: Event) => {
      const li = (e.target as HTMLElement).closest<HTMLElement>("[data-skill]");
      return li ? skills.findIndex((s) => s.id === li.dataset.skill) : -1;
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || drag.active) return;
      const i = tagIndex(e);
      const next = i >= 0 && alpha[i] > 0.5 ? i : null;
      if (next === hovered) return;
      hovered = next;
      onHover(next === null ? null : skills[next].id);
      render();
      kick();
    };
    const onLeave = () => {
      if (hovered === null) return;
      hovered = null;
      onHover(null);
      kick();
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag.id = e.pointerId;
      drag.x0 = drag.x = e.clientX;
      drag.t = performance.now();
      drag.moved = false;
      drag.tag = tagIndex(e);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(e.clientX - drag.x0) > 6) {
        drag.moved = true;
        drag.active = true;
        stage.setPointerCapture(e.pointerId);
        stage.dataset.dragging = "true";
        if (input.current.selected) onSelect(null);
        hovered = null;
        onHover(null);
        kick();
      }
      if (!drag.active) return;
      const now = performance.now();
      const du = -dx / curve.length;
      phase += du;
      const dt = Math.max((now - drag.t) / 1000, 0.008);
      velocity = Math.max(-MAX_FLING, Math.min(MAX_FLING, du / dt));
      drag.x = e.clientX;
      drag.t = now;
      if (!input.current.motionOK) render();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      drag.id = -1;
      if (drag.active) {
        drag.active = false;
        delete stage.dataset.dragging;
        if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
        if (performance.now() - drag.t > 120) velocity = 0; // held still before letting go: no fling
        kick();
        return;
      }
      if (e.type === "pointercancel") return;
      // a click / tap
      const i = drag.tag;
      if (i >= 0 && alpha[i] > 0.5) onSelect(input.current.selected === skills[i].id ? null : skills[i].id);
      else if (input.current.selected) onSelect(null);
    };

    stage.addEventListener("pointerover", onOver);
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);

    layoutSvg();
    render();
    if (!input.current.motionOK) kick();

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      stage.removeEventListener("pointerover", onOver);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      kickRef.current = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one engine per mount; live inputs come through refs
  }, []);

  // Still figure for the server render / first paint. Computed once: later renders must
  // not touch the tags' inline styles (the engine owns them from the first frame on).
  const [still] = useState(() => {
    const strands = stillStrands();
    const vis = skills.filter((s) => visible.has(s.id));
    const at = new Map<string, { left: string; top: string; opacity: number; transform: string; zIndex: number }>();
    skills.forEach((s) => {
      const k = vis.findIndex((v) => v.id === s.id);
      const p = stillPoint(k >= 0 ? k / Math.max(1, vis.length) : 0);
      const d = (p.z + 1) / 2;
      at.set(s.id, {
        left: `${p.left.toFixed(2)}%`,
        top: `${p.top.toFixed(2)}%`,
        opacity: k >= 0 ? Number((0.4 + 0.6 * d).toFixed(2)) : 0,
        transform: `translate(-50%, -50%) scale(${(0.8 + 0.28 * d).toFixed(2)})`,
        zIndex: Math.round(d * 200) + 1,
      });
    });
    return { strands, at };
  });
  const still0 = still.strands;

  return (
    <div
      ref={stageRef}
      className="sx-inf-stage"
      tabIndex={0}
      role="group"
      aria-roledescription="skill loop"
      aria-label={label}
      aria-describedby={describedBy}
      onKeyDown={onKeyDown}
    >
      {/* back strand (under the tags) */}
      <svg
        ref={(el) => {
          svgRefs.current[0] = el;
        }}
        aria-hidden
        className="sx-inf-svg sx-inf-svg-back"
        viewBox={still0.viewBox}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="sx-inf-grad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#569A7E" />
            <stop offset="0.5" stopColor="#00C976" />
            <stop offset="1" stopColor="#00E586" />
          </linearGradient>
        </defs>
        <path ref={trackRef} className="sx-inf-track" d={still0.track} pathLength={1} />
        <path ref={backRef} className="sx-inf-back" d={still0.back} pathLength={1} />
      </svg>

      <ul aria-hidden className="sx-inf-tags">
        {skills.map((s, i) => {
          return (
            <li
              key={s.id}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              data-skill={s.id}
              data-cat={s.category}
              className="sx-inf-tag"
              style={still.at.get(s.id)}
            >
              <span className="sx-inf-chip" data-flip={s.id}>
                <s.Icon aria-hidden className="sx-inf-icon" />
                <span className="whitespace-nowrap">{s.name}</span>
              </span>
            </li>
          );
        })}
      </ul>

      {/* front strand (over the tags behind it) */}
      <svg
        ref={(el) => {
          svgRefs.current[1] = el;
        }}
        aria-hidden
        className="sx-inf-svg sx-inf-svg-front"
        viewBox={still0.viewBox}
        preserveAspectRatio="none"
      >
        <path ref={frontGlowRef} className="sx-inf-front-glow" d={still0.front} pathLength={1} />
        <path ref={frontRef} className="sx-inf-front" d={still0.front} pathLength={1} />
      </svg>

      {/* pen-tool anchors: the crossing and the two tips (with handles) */}
      <div ref={anchorsRef} aria-hidden className="sx-inf-anchors">
        <span data-anchor className="sx-inf-anchor sx-inf-anchor-l" />
        <span data-anchor className="sx-inf-anchor sx-inf-anchor-c" />
        <span data-anchor className="sx-inf-anchor sx-inf-anchor-r" />
      </div>

      {/* light running the loop */}
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          aria-hidden
          ref={(el) => {
            sparkRefs.current[i] = el;
          }}
          className="sx-inf-spark"
        />
      ))}
    </div>
  );
});

export default InfinityStage;
