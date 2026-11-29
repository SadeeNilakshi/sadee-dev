"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Project } from "@/lib/getProjects";
import { Maximize2 } from "lucide-react";
import { FaGithub, FaFigma } from "react-icons/fa";

type Props = {
  project: Project;
  /** Opens the details view; `origin` is the card's centre on screen (CSS transform-origin). */
  onOpen: (origin: string) => void;
};

export default function ProjectCard({ project, onOpen }: Props) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleMouseEnter = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  // Touch screens have no hover: the preview plays (muted) while the card is
  // mostly on screen, and pauses when it scrolls away.
  useEffect(() => {
    const video = videoRef.current;
    const card = cardRef.current;
    if (!video || !card || window.matchMedia("(hover: hover)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.6 }
    );
    io.observe(card);
    return () => io.disconnect();
  }, []);

  const open = () => {
    videoRef.current?.pause();
    const r = cardRef.current?.getBoundingClientRect();
    onOpen(r ? `${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px` : "50% 50%");
  };

  const isUIUX = !!project.video;

  return (
      /* ================= CARD =================
         Fixed width, content-driven height: cards in a row stretch to the same
         height and their buttons line up at the bottom. */
      <div
        ref={cardRef}
        className="
          group
          w-[min(330px,calc(100vw-3rem))] md:w-[340px] lg:w-[360px]
          min-h-[475px]
          bg-white/5 border border-white/10
          rounded-2xl overflow-hidden
          transition-[transform,box-shadow,border-color] duration-500 ease-out
          hover:-translate-y-1.5 hover:border-[#00E586]/40
          hover:shadow-[0_0_35px_rgba(0,229,134,0.35)]
          shadow-[0_0_20px_rgba(0,229,134,0.15)]
          flex flex-col
        "
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* MEDIA — opens the details view */}
        <button
          type="button"
          onClick={open}
          aria-label={`Open details: ${project.name}`}
          className="relative block w-full h-[225px] shrink-0 bg-black overflow-hidden cursor-pointer
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00E586]"
        >
          {project.video ? (
            <video
              ref={videoRef}
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover"
            >
              <source src={project.video} type="video/mp4" />
            </video>
          ) : project.img ? (
            <Image
              src={project.img}
              alt={project.name}
              fill
              sizes="(min-width: 1024px) 360px, (min-width: 768px) 340px, 330px"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/40 text-sm">
              No Preview
            </div>
          )}

          {/* soft fade into the card body */}
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />

          {/* Expand — on every card now (it used to exist for video projects only) */}
          <span
            aria-hidden
            className="absolute top-2 right-2 z-10 bg-black/60 p-2 rounded-full text-white
                       transition-[background-color,transform] duration-300 group-hover:bg-black group-hover:scale-110"
          >
            <Maximize2 size={16} />
          </span>
        </button>

        {/* CONTENT */}
        <div className="p-4 flex flex-col flex-1">
          <h3 className="text-lg font-semibold text-white">
            {project.name}
          </h3>

          {/* clamped here; the full text is in the details view */}
          <p className="text-white/70 text-sm mt-2 line-clamp-4">
            {project.description}
          </p>

          {/* ACTION BUTTONS — same links and rules as before */}
          <div className="mt-auto flex justify-center gap-4 pt-6 flex-wrap">
            {/* PRIMARY BUTTON */}
            {(project.git_link || project.video) && (
              <a
                href={project.git_link || project.live_link}
                target="_blank"
                rel="noopener noreferrer"
                className="
                  group/btn flex items-center gap-2 px-5 py-2.5 text-sm
                  font-lato rounded-full
                  bg-[#0F0E16]/60 backdrop-blur-md
                  border border-[#00E586]/40
                  text-[#00E586]
                  transition-all duration-300
                  hover:border-[#00E586]
                  hover:text-black
                  hover:bg-[#00E586]
                "
              >
                {isUIUX ? <FaFigma className="transition-transform group-hover/btn:scale-110" /> : <FaGithub className="transition-transform group-hover/btn:scale-110" />}
                {isUIUX ? "View in Figma" : "View in GitHub"}
              </a>
            )}

            {/* OUTLINE: LIVE */}
            {project.live_link && (
              <a
                href={project.live_link}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 text-sm rounded-full font-lato
                border border-white/40 text-white/80
                hover:bg-white hover:text-black transition"
              >
                View Live
              </a>
            )}

            {/* OUTLINE: USE CASE */}
            {project.usecase_pdf && (
              <a
                href={project.usecase_pdf}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 text-sm rounded-full font-lato
                border border-white/40 text-white/80
                hover:bg-white hover:text-black transition"
              >
                Case Study
              </a>
            )}
          </div>
        </div>
      </div>
  );
}
