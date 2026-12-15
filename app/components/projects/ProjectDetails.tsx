"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import { X } from "lucide-react";
import { FaGithub, FaFigma } from "react-icons/fa";
import { Project } from "@/lib/getProjects";

const noSubscribe = () => () => {};
const ease = [0.22, 1, 0.36, 1] as const;

type Props = {
  project: Project | null;
  /** Screen point the panel grows from (the card's centre). */
  origin?: string;
  onClose: () => void;
};

/**
 * Project details: a centred panel on larger screens that grows out of the card
 * that opened it, and a bottom sheet on phones that can be dragged down to close.
 * Rendered into <body> so no transformed ancestor can clip or move it.
 * Escape and the backdrop close it; focus moves in, stays in, and returns to the
 * card on close; the page behind doesn't scroll (and doesn't shift).
 */
export default function ProjectDetails({ project, origin, onClose }: Props) {
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>{project && <Panel key={project.id} project={project} origin={origin} onClose={onClose} />}</AnimatePresence>,
    document.body
  );
}

function usePhone() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(max-width: 767px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false
  );
}

function Panel({ project, origin, onClose }: { project: Project; origin?: string; onClose: () => void }) {
  const phone = usePhone();
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drag = useDragControls(); // the phone sheet drags from its handle only, so its content still scrolls
  const [titleId] = useState(() => `sx-project-${project.id}`);

  // Lock the page (keeping the scrollbar's space so nothing shifts), move focus
  // in, and give it back to whatever opened the panel on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const before = { overflow: html.style.overflow, pad: document.body.style.paddingRight };
    const gutter = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (gutter > 0) document.body.style.paddingRight = `${gutter}px`;
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>("a[href], button, video[controls], [tabindex]:not([tabindex='-1'])")
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    // Capture phase: a focused <video> with native controls swallows keys (Escape
    // included) before they would bubble up to the document.
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      html.style.overflow = before.overflow;
      document.body.style.paddingRight = before.pad;
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 650) onClose();
  };

  const isUIUX = !!project.video;

  // Desktop: grows out of the card. Phone: slides up from the bottom edge.
  const motionProps = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : phone
      ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
      : { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.94 } };

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-6">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />

      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        {...motionProps}
        transition={{ duration: phone ? 0.4 : 0.42, ease }}
        style={!phone && origin ? { transformOrigin: originInPanel(origin) } : undefined}
        drag={phone && !reduce ? "y" : false}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={onDragEnd}
        className="relative w-full md:max-w-4xl max-h-[92svh] md:max-h-[88vh] flex flex-col overflow-hidden
                   rounded-t-3xl md:rounded-3xl bg-[#0F0E16] border border-white/10
                   shadow-[0_30px_80px_rgba(0,0,0,0.6),0_0_40px_rgba(0,229,134,0.15)]"
      >
        {/* phone drag handle */}
        <div
          aria-hidden
          onPointerDown={(e) => drag.start(e)}
          className="md:hidden flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing touch-none"
        >
          <span className="h-1.5 w-12 rounded-full bg-white/20" />
        </div>

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full flex items-center justify-center
                     bg-black/60 text-white border border-white/10 transition hover:bg-[#00E586] hover:text-black
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E586]"
        >
          <X size={18} />
        </button>

        <div className="overflow-y-auto overscroll-contain">
          {/* MEDIA */}
          <div className="sx-dv-media relative w-full aspect-video bg-black">
            {project.video ? (
              <video controls autoPlay playsInline className="absolute inset-0 w-full h-full object-contain">
                <source src={project.video} type="video/mp4" />
              </video>
            ) : project.img ? (
              <Image src={project.img} alt={project.name} fill sizes="(min-width: 768px) 896px, 100vw" className="object-contain" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-white/40 text-sm">No Preview</div>
            )}
          </div>

          {/* TEXT */}
          <div className="p-6 md:p-8 text-left">
            <h3 id={titleId} className="sx-dv-in text-xl md:text-2xl font-semibold text-white" style={{ "--d": 0 } as CSSProperties}>
              {project.name}
            </h3>
            <span aria-hidden className="sx-dv-rule block mt-3 h-[2px] w-14 rounded-full bg-gradient-to-r from-[#00E586] to-transparent" />
            <p className="sx-dv-in mt-4 text-white/75 leading-relaxed whitespace-pre-line" style={{ "--d": 1 } as CSSProperties}>
              {project.description}
            </p>

            {/* LINKS — the same rules as the card */}
            <div className="sx-dv-in mt-8 flex flex-wrap gap-3" style={{ "--d": 2 } as CSSProperties}>
              {(project.git_link || project.video) && (
                <a
                  href={project.git_link || project.live_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-lato rounded-full
                             border border-[#00E586]/40 text-[#00E586] transition-all duration-300
                             hover:border-[#00E586] hover:text-black hover:bg-[#00E586]"
                >
                  {isUIUX ? <FaFigma /> : <FaGithub />}
                  {isUIUX ? "View in Figma" : "View in GitHub"}
                </a>
              )}
              {project.live_link && (
                <a
                  href={project.live_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 text-sm rounded-full font-lato border border-white/40 text-white/80 hover:bg-white hover:text-black transition"
                >
                  View Live
                </a>
              )}
              {project.usecase_pdf && (
                <a
                  href={project.usecase_pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 text-sm rounded-full font-lato border border-white/40 text-white/80 hover:bg-white hover:text-black transition"
                >
                  Case Study
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** The panel is centred on screen; turn the card's screen point into a
 *  transform-origin relative to the panel's own centre (a good approximation
 *  before it has been measured). */
function originInPanel(origin: string) {
  const [x, y] = origin.split(" ").map((v) => parseFloat(v));
  if (Number.isNaN(x) || Number.isNaN(y)) return "50% 50%";
  const dx = x - window.innerWidth / 2;
  const dy = y - window.innerHeight / 2;
  return `calc(50% + ${Math.round(dx)}px) calc(50% + ${Math.round(dy)}px)`;
}
