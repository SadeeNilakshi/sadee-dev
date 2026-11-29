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
  /** Wide layout for the newest project of the selected category (tablet and up). */
  featured?: boolean;
  /** Category name shown above the title. */
  label?: string;
};

export default function ProjectCard({ project, onOpen, featured = false, label }: Props) {
  const cardRef = useRef<HTMLElement | null>(null);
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
  // mostly on screen, and pauses when it scrolls (or swipes) away.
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
    <article
      ref={cardRef}
      className={`sx-pcard group${featured ? " sx-pcard-featured" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* MEDIA — opens the details view */}
      <button type="button" onClick={open} aria-label={`Open details: ${project.name}`} className="sx-pcard-media">
        {project.video ? (
          <video ref={videoRef} muted loop playsInline preload="metadata" className="h-full w-full object-cover">
            <source src={project.video} type="video/mp4" />
          </video>
        ) : project.img ? (
          <Image
            src={project.img}
            alt={project.name}
            fill
            sizes={
              featured
                ? "(min-width: 1024px) 680px, (min-width: 768px) 420px, 84vw"
                : "(min-width: 1024px) 400px, (min-width: 768px) 360px, 84vw"
            }
            className="sx-pcard-img object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-sm text-white/40">No Preview</span>
        )}

        <span aria-hidden className="sx-pcard-shade" />
        <span aria-hidden className="sx-pcard-view">
          <Maximize2 size={14} strokeWidth={2.2} />
          View details
        </span>
      </button>

      {/* CONTENT */}
      <div className="sx-pcard-body">
        <p className="sx-pcard-meta">
          {featured && <span className="sx-pcard-latest">Latest</span>}
          {label}
        </p>

        <h3 className="sx-pcard-title">{project.name}</h3>

        {/* clamped here; the full text is in the details view */}
        <p className="sx-pcard-desc">{project.description}</p>

        {/* ACTION BUTTONS — same links and rules as before */}
        <div className="sx-pcard-actions">
          {/* PRIMARY BUTTON */}
          {(project.git_link || project.video) && (
            <a
              href={project.git_link || project.live_link}
              target="_blank"
              rel="noopener noreferrer"
              className="sx-pbtn group/btn font-lato"
            >
              {isUIUX ? (
                <FaFigma className="transition-transform group-hover/btn:scale-110" />
              ) : (
                <FaGithub className="transition-transform group-hover/btn:scale-110" />
              )}
              {isUIUX ? "View in Figma" : "View in GitHub"}
            </a>
          )}

          {/* OUTLINE: LIVE */}
          {project.live_link && (
            <a href={project.live_link} target="_blank" rel="noopener noreferrer" className="sx-plink font-lato">
              View Live
            </a>
          )}

          {/* OUTLINE: USE CASE */}
          {project.usecase_pdf && (
            <a href={project.usecase_pdf} target="_blank" rel="noopener noreferrer" className="sx-plink font-lato">
              Case Study
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
